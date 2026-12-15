import { PublicKey, TransactionInstruction } from '@solana/web3.js';
import { address, createNoopSigner, createSolanaRpc, type Instruction } from '@solana/kit';
import { WhirlpoolDeployment, setNativeMintWrappingStrategy, swapInstructions } from '@orca-so/whirlpools';
import { env } from '../../config/env.js';
import { WSOL_MINT } from '../../config/constants.js';
import type { RouteHop } from '../../types/execution.types.js';
import { AppError } from '../../utils/errors.js';
import { jupiterClient, type JupiterClient } from '../jupiter/jupiter.client.js';
import { mapRoute, priceImpactPercent } from '../jupiter/jupiter.mapper.js';
import { GUARD_BYTES_BUDGET, MAX_TRANSACTION_BYTES, jupiterSwapParts, type SwapParts } from './guard.instructions.js';

export interface RouteRequest {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
  /** The wallet that will sign. Its token accounts appear in the instructions. */
  taker: string;
}

/** A priced swap plus its instructions, before the guard is added. */
export interface GuardRoute {
  source: 'jupiter-swap-v2' | 'orca-whirlpool-devnet';
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  /** Slippage-adjusted minimum; DepthGuard enforces it on-chain. */
  minOutAmount: string;
  slippageBps: number | null;
  priceImpactPct: number | null;
  router: string;
  route: RouteHop[];
  parts: SwapParts;
}

export interface RouteSource {
  route(req: RouteRequest): Promise<GuardRoute>;
}

/** Mainnet: Jupiter Swap API V2 /build, leaving room in the transaction for the guard. */
export class JupiterRouteSource implements RouteSource {
  constructor(private readonly jupiter: JupiterClient = jupiterClient) {}

  async route(req: RouteRequest): Promise<GuardRoute> {
    const build = await this.jupiter.build({ ...req, maxBytes: MAX_TRANSACTION_BYTES - GUARD_BYTES_BUDGET });
    if (build.inputMint !== req.inputMint || build.outputMint !== req.outputMint || build.inAmount !== req.amount) {
      throw new AppError(502, 'Jupiter response does not match the requested swap', 'UPSTREAM_MISMATCH');
    }
    if (build.swapMode !== 'ExactIn') throw new AppError(502, 'Jupiter returned a non-ExactIn route', 'UPSTREAM_MISMATCH');
    return {
      source: 'jupiter-swap-v2',
      inputMint: build.inputMint,
      outputMint: build.outputMint,
      inAmount: build.inAmount,
      outAmount: build.outAmount,
      minOutAmount: build.otherAmountThreshold,
      slippageBps: build.slippageBps ?? null,
      priceImpactPct: priceImpactPercent(build),
      router: 'jupiter-build',
      route: mapRoute(build),
      parts: jupiterSwapParts(build),
    };
  }
}

/*
 * Devnet: Jupiter has no devnet routing, so devnet swaps go through Orca's
 * Whirlpool program on its devnet SOL/devUSDC pool (Orca's official devnet
 * test tokens; devUSDC comes from Orca's devnet faucet, not Circle).
 */
export const DEVNET_USDC_MINT = 'BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k';
export const DEVNET_SOL_USDC_WHIRLPOOL = '3KBZiL2g8C7tiJ32hTv5v3KM7aK9htpqTw4cTXz1HvPt';
const WHIRLPOOL_PROGRAM = 'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc';
/** Use the wSOL associated account: a fresh keypair account would need a second signer. */
setNativeMintWrappingStrategy('ata');

/** @solana/kit instruction → web3.js v1. Kit roles: 0 read, 1 write, 2 read+signer, 3 write+signer. */
export function fromKitInstruction(ix: Instruction): TransactionInstruction {
  return new TransactionInstruction({
    programId: new PublicKey(ix.programAddress),
    keys: (ix.accounts ?? []).map((a) => ({
      pubkey: new PublicKey(a.address),
      isSigner: a.role >= 2,
      isWritable: (a.role & 1) === 1,
    })),
    data: Buffer.from(ix.data ?? new Uint8Array()),
  });
}

export class OrcaDevnetRouteSource implements RouteSource {
  private readonly rpc = createSolanaRpc(env.DEVNET_RPC_URL);

  async route(req: RouteRequest): Promise<GuardRoute> {
    const pair = new Set([req.inputMint, req.outputMint]);
    if (!pair.has(WSOL_MINT) || !pair.has(DEVNET_USDC_MINT)) {
      throw new AppError(422, 'Devnet swaps support only SOL ↔ devUSDC (Orca devnet pool)', 'UNSUPPORTED_PAIR');
    }
    const slippageBps = req.slippageBps ?? 100;
    let result: Awaited<ReturnType<typeof swapInstructions<{ inputAmount: bigint; mint: ReturnType<typeof address> }>>>;
    try {
      result = await swapInstructions(
        this.rpc,
        { inputAmount: BigInt(req.amount), mint: address(req.inputMint) },
        address(DEVNET_SOL_USDC_WHIRLPOOL),
        { slippageToleranceBps: slippageBps, signer: createNoopSigner(address(req.taker)), whirlpoolDeployment: WhirlpoolDeployment.devnet }
      );
    } catch (err) {
      throw new AppError(502, `Orca devnet quote failed: ${(err as Error).message}`, 'UPSTREAM_ERROR');
    }
    const ixs = result.instructions.map(fromKitInstruction);
    const swapAt = ixs.findIndex((ix) => ix.programId.toBase58() === WHIRLPOOL_PROGRAM);
    if (swapAt < 0 || ixs.filter((ix) => ix.programId.toBase58() === WHIRLPOOL_PROGRAM).length !== 1) {
      throw new AppError(502, 'Orca returned an unexpected instruction layout', 'UPSTREAM_MISMATCH');
    }
    const { quote } = result;
    return {
      source: 'orca-whirlpool-devnet',
      inputMint: req.inputMint,
      outputMint: req.outputMint,
      inAmount: quote.tokenIn.toString(),
      outAmount: quote.tokenEstOut.toString(),
      minOutAmount: quote.tokenMinOut.toString(),
      slippageBps,
      priceImpactPct: null,
      router: 'orca-whirlpool',
      route: [
        {
          ammKey: DEVNET_SOL_USDC_WHIRLPOOL,
          label: 'Orca Whirlpool (devnet)',
          inputMint: req.inputMint,
          outputMint: req.outputMint,
          inAmount: quote.tokenIn.toString(),
          outAmount: quote.tokenEstOut.toString(),
          percent: 100,
        },
      ],
      parts: { computeBudget: [], setup: ixs.slice(0, swapAt), swap: [ixs[swapAt]!], cleanup: ixs.slice(swapAt + 1), lookupTables: [] },
    };
  }
}
