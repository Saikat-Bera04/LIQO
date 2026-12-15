import { randomBytes } from 'node:crypto';
import { PublicKey, VersionedTransaction, type AddressLookupTableAccount, type VersionedMessage } from '@solana/web3.js';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { ORDER_TRACKING_TTL_MS, QUOTE_MAX_AGE_MS } from '../../config/constants.js';
import type { GuardedOrderSummary, GuardedSubmitResult, GuardStatus } from '../../types/execution.types.js';
import { AppError } from '../../utils/errors.js';
import { SolanaClient, solanaClient } from '../solana/solana.client.js';
import {
  GuardTransactionTooLarge,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  associatedTokenAddress,
  composeGuardedTransaction,
  sessionPda,
  type GuardAccounts,
  type SwapParts,
} from './guard.instructions.js';
import { checkSignedAgainstIssued } from './guard.verify.js';
import { JupiterRouteSource, OrcaDevnetRouteSource, type RouteSource } from './route-sources.js';

export type Cluster = 'mainnet' | 'devnet';

const STATUS_TTL_MS = 60_000;
const MAX_COMPUTE_UNITS = 1_400_000;
/** Simulation margin on compute units: /build does not set a CU limit. */
const CU_MARGIN = 1.2;

const accountInfoSchema = z.object({
  value: z.object({ owner: z.string(), executable: z.boolean() }).passthrough().nullable(),
});
const blockhashSchema = z.object({ value: z.object({ blockhash: z.string(), lastValidBlockHeight: z.number().int() }) });
const simulationSchema = z.object({
  value: z
    .object({ err: z.unknown(), logs: z.array(z.string()).nullable().optional(), unitsConsumed: z.number().int().optional() })
    .passthrough(),
});

type GuardedState = 'issued' | 'submitting' | 'submitted' | 'unknown';

export interface TrackedGuardedOrder {
  requestId: string;
  tradeId: string;
  cluster: Cluster;
  taker: string;
  inputMint: string;
  outputMint: string;
  outAmount: string;
  minOutAmount: string;
  /** The unsigned message we issued; a submission is checked against it (guard.verify.ts). */
  message: VersionedMessage;
  lookupTables: AddressLookupTableAccount[];
  issuedAt: number;
  state: GuardedState;
  result?: GuardedSubmitResult;
}

/**
 * Guarded swaps: a route's instructions (Jupiter /build on mainnet, Orca on devnet) wrapped in DepthGuard's
 * begin_trade / finalize_trade, so the swap reverts on-chain unless the
 * user's output account grows by at least the minimum.
 *
 * The backend never signs. It returns an unsigned transaction for the
 * user's wallet, and later sends only a transaction whose message is
 * byte-identical to the one it issued.
 */
export class GuardService {
  private readonly orders = new Map<string, TrackedGuardedOrder>();
  private cached: GuardStatus | null = null;
  readonly programId: PublicKey;

  constructor(
    readonly cluster: Cluster,
    private readonly source: RouteSource,
    private readonly rpc: SolanaClient,
    programId: string = env.DEPTHGUARD_PROGRAM_ID
  ) {
    this.programId = new PublicKey(programId);
  }

  async status(): Promise<GuardStatus> {
    if (this.cached && Date.now() - Date.parse(this.cached.checkedAt) < STATUS_TTL_MS) return this.cached;
    const checkedAt = new Date().toISOString();
    try {
      const res = await this.rpc.call(
        'getAccountInfo',
        [this.programId.toBase58(), { encoding: 'base64', dataSlice: { offset: 0, length: 0 }, commitment: 'confirmed' }],
        accountInfoSchema
      );
      this.cached = { programId: this.programId.toBase58(), deployed: res.value?.executable === true, checkedAt };
      return this.cached;
    } catch (err) {
      // Not cached: a transient RPC failure should not hide the guard for a minute.
      return { programId: this.programId.toBase58(), deployed: false, checkedAt, error: (err as Error).message };
    }
  }

  async createOrder(p: { inputMint: string; outputMint: string; amount: string; slippageBps?: number; taker: string }): Promise<GuardedOrderSummary> {
    const status = await this.status();
    if (!status.deployed) {
      throw new AppError(503, 'DepthGuard program is not deployed on this cluster; guarded swaps are unavailable', 'GUARD_UNAVAILABLE', {
        programId: status.programId,
      });
    }

    const route = await this.source.route(p);
    if (BigInt(route.outAmount) <= 0n || BigInt(route.minOutAmount) <= 0n) {
      throw new AppError(422, 'No route with positive output', 'NO_ROUTE');
    }

    const user = new PublicKey(p.taker);
    const outputMint = new PublicKey(p.outputMint);
    const tokenProgram = await this.mintProgram(outputMint);
    const tradeId = randomBytes(8).readBigUInt64LE();
    const guard: GuardAccounts = {
      programId: this.programId,
      user,
      outputMint,
      outputTokenAccount: associatedTokenAddress(user, outputMint, tokenProgram),
      tokenProgram,
      tradeId,
    };
    // The route's slippage-adjusted minimum, now enforced by our program on the
    // user's own output account rather than only inside the route.
    const minimumOutput = BigInt(route.minOutAmount);

    const { value: latest } = await this.rpc.call('getLatestBlockhash', [{ commitment: 'confirmed' }], blockhashSchema);
    const computeUnitLimit = await this.simulateUnits(route.parts, guard, minimumOutput, latest.blockhash);
    const tx = this.compose(route.parts, guard, minimumOutput, computeUnitLimit, latest.blockhash);

    const fetchedAt = Date.now();
    const requestId = `dg-${this.cluster === 'devnet' ? 'dev-' : ''}${tradeId}`;
    this.prune();
    this.orders.set(requestId, {
      requestId,
      tradeId: tradeId.toString(),
      cluster: this.cluster,
      taker: p.taker,
      inputMint: p.inputMint,
      outputMint: p.outputMint,
      outAmount: route.outAmount,
      minOutAmount: minimumOutput.toString(),
      message: tx.message,
      lookupTables: route.parts.lookupTables,
      issuedAt: fetchedAt,
      state: 'issued',
    });

    return {
      source: route.source,
      cluster: this.cluster,
      requestId,
      inputMint: route.inputMint,
      outputMint: route.outputMint,
      inAmount: route.inAmount,
      outAmount: route.outAmount,
      minOutAmount: minimumOutput.toString(),
      slippageBps: route.slippageBps,
      priceImpactPct: route.priceImpactPct,
      inUsdValue: null,
      outUsdValue: null,
      router: route.router,
      route: route.route,
      fetchedAt: new Date(fetchedAt).toISOString(),
      expiresAt: new Date(fetchedAt + QUOTE_MAX_AGE_MS).toISOString(),
      taker: p.taker,
      transaction: Buffer.from(tx.serialize()).toString('base64'),
      lastValidBlockHeight: String(latest.lastValidBlockHeight),
      guard: {
        programId: this.programId.toBase58(),
        tradeId: tradeId.toString(),
        session: sessionPda(this.programId, user, tradeId).toBase58(),
        outputTokenAccount: guard.outputTokenAccount.toBase58(),
        minimumOutput: minimumOutput.toString(),
        computeUnitLimit,
      },
    };
  }

  getOrder(requestId: string): TrackedGuardedOrder | undefined {
    this.prune();
    return this.orders.get(requestId);
  }

  /** Sends a wallet-signed guarded transaction once, if it still carries the issued order intact. */
  async submit(signedTransaction: string, requestId: string): Promise<GuardedSubmitResult> {
    const order = this.getOrder(requestId);
    if (!order) throw new AppError(404, 'Unknown or expired requestId — request a new guarded order', 'ORDER_UNKNOWN');
    if (order.state === 'submitting') throw new AppError(409, 'This order is already being submitted', 'DUPLICATE_SUBMISSION');
    if (order.state === 'submitted') {
      throw new AppError(409, 'This order was already submitted', 'DUPLICATE_SUBMISSION', { previous: order.result });
    }
    if (order.state === 'unknown') {
      throw new AppError(409, 'Previous submission outcome is unknown; check POST /api/trade/receipt before retrying', 'SUBMISSION_OUTCOME_UNKNOWN');
    }

    let tx: VersionedTransaction;
    try {
      tx = VersionedTransaction.deserialize(Buffer.from(signedTransaction, 'base64'));
    } catch {
      throw new AppError(400, 'signedTransaction is not a valid versioned transaction', 'VALIDATION_ERROR');
    }
    const check = checkSignedAgainstIssued(tx.message, order.message, order.lookupTables, this.programId);
    if (!check.ok) {
      throw new AppError(400, `Signed transaction does not match the issued guarded order: ${check.reason}`, 'TRANSACTION_MISMATCH');
    }
    const feePayerSig = tx.signatures[0];
    if (!feePayerSig || feePayerSig.every((b) => b === 0)) {
      throw new AppError(400, 'Transaction is not signed by the taker', 'VALIDATION_ERROR');
    }

    order.state = 'submitting';
    try {
      // Resending identical signed bytes cannot execute twice (same signature), so the RPC retry is safe.
      const signature = await this.rpc.call(
        'sendTransaction',
        [signedTransaction, { encoding: 'base64', preflightCommitment: 'confirmed', maxRetries: 5 }],
        z.string()
      );
      order.result = {
        requestId,
        signature,
        walletAddedPrograms: check.walletAddedPrograms,
        note: 'Sent to the cluster, not settled. Verify with POST /api/trade/receipt.',
      };
      order.state = 'submitted';
      return order.result;
    } catch (err) {
      // Preflight rejection (-32002) and signature failures mean nothing was broadcast.
      const rpcCode = err instanceof AppError ? (err.details as { rpcCode?: number } | undefined)?.rpcCode : undefined;
      const definitive = rpcCode === -32002 || rpcCode === -32003;
      order.state = definitive ? 'issued' : 'unknown';
      if (definitive) throw new AppError(422, (err as Error).message, 'GUARD_PREFLIGHT_FAILED');
      throw err;
    }
  }

  private async mintProgram(mint: PublicKey): Promise<PublicKey> {
    const res = await this.rpc.call('getAccountInfo', [mint.toBase58(), { encoding: 'base64', commitment: 'confirmed' }], accountInfoSchema);
    const owner = res.value?.owner;
    if (owner === TOKEN_PROGRAM_ID.toBase58()) return TOKEN_PROGRAM_ID;
    if (owner === TOKEN_2022_PROGRAM_ID.toBase58()) return TOKEN_2022_PROGRAM_ID;
    throw new AppError(422, 'Output mint is not an SPL Token or Token-2022 mint on this cluster', 'UNSUPPORTED_MINT');
  }

  private compose(parts: SwapParts, guard: GuardAccounts, minimumOutput: bigint, computeUnitLimit: number, blockhash: string) {
    try {
      return composeGuardedTransaction(parts, guard, { minimumOutput, computeUnitLimit, recentBlockhash: blockhash });
    } catch (e) {
      if (e instanceof GuardTransactionTooLarge) {
        throw new AppError(422, 'This route is too large to carry the guard; try a smaller amount or another pair', 'GUARD_TX_TOO_LARGE');
      }
      throw e;
    }
  }

  /** Simulates the guarded transaction; a failing simulation is reported, not hidden. */
  private async simulateUnits(parts: SwapParts, guard: GuardAccounts, minimumOutput: bigint, blockhash: string): Promise<number> {
    const draft = this.compose(parts, guard, minimumOutput, MAX_COMPUTE_UNITS, blockhash);
    const sim = await this.rpc.call(
      'simulateTransaction',
      [
        Buffer.from(draft.serialize()).toString('base64'),
        { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed' },
      ],
      simulationSchema
    );
    if (sim.value.err) {
      throw new AppError(422, 'Guarded transaction failed simulation', 'GUARD_SIMULATION_FAILED', {
        error: sim.value.err,
        logs: (sim.value.logs ?? []).slice(-12),
      });
    }
    const used = sim.value.unitsConsumed ?? MAX_COMPUTE_UNITS;
    return Math.min(MAX_COMPUTE_UNITS, Math.ceil(used * CU_MARGIN));
  }

  private prune(): void {
    const cutoff = Date.now() - ORDER_TRACKING_TTL_MS;
    for (const [id, o] of this.orders) if (o.issuedAt < cutoff) this.orders.delete(id);
  }
}

export const guardServices: Record<Cluster, GuardService> = {
  mainnet: new GuardService('mainnet', new JupiterRouteSource(), solanaClient),
  devnet: new GuardService('devnet', new OrcaDevnetRouteSource(), new SolanaClient(env.DEVNET_RPC_URL)),
};

/** The service that issued `requestId`, if any. */
export function guardForRequest(requestId: string): GuardService | undefined {
  return Object.values(guardServices).find((g) => g.getOrder(requestId));
}
