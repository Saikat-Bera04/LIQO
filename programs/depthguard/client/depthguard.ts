/**
 * DepthGuard client: PDA derivation, guard instructions, transaction
 * composition (including Jupiter Swap API V2 `/build` responses) and
 * receipt decoding.
 */
import { BN, Program, utils } from '@coral-xyz/anchor';
import {
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  PublicKey,
  SYSVAR_INSTRUCTIONS_PUBKEY,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
  VersionedTransactionResponse,
} from '@solana/web3.js';
import type { Depthguard } from '../idl/depthguard';

export const SESSION_SEED = Buffer.from('execution');

export function u64Le(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(value);
  return buf;
}

/** Session PDA: ["execution", user, trade_id as u64 little-endian]. */
export function deriveSessionPda(programId: PublicKey, user: PublicKey, tradeId: bigint): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SESSION_SEED, user.toBuffer(), u64Le(tradeId)], programId);
}

export interface GuardAccounts {
  user: PublicKey;
  outputMint: PublicKey;
  /** The user's token account that must receive the swap output. */
  outputTokenAccount: PublicKey;
  /** TOKEN_PROGRAM_ID or TOKEN_2022_PROGRAM_ID: the program that owns outputMint. */
  tokenProgram: PublicKey;
  /** Defaults to the derived PDA. Override only to test rejection. */
  session?: PublicKey;
}

export function beginTradeIx(
  program: Program<Depthguard>,
  a: GuardAccounts,
  tradeId: bigint,
  minimumOutput: bigint,
): Promise<TransactionInstruction> {
  return program.methods
    .beginTrade(new BN(tradeId.toString()), new BN(minimumOutput.toString()))
    .accountsStrict({
      user: a.user,
      session: a.session ?? deriveSessionPda(program.programId, a.user, tradeId)[0],
      outputTokenAccount: a.outputTokenAccount,
      outputMint: a.outputMint,
      instructionsSysvar: SYSVAR_INSTRUCTIONS_PUBKEY,
      tokenProgram: a.tokenProgram,
      systemProgram: SystemProgram.programId,
    })
    .instruction();
}

export function finalizeTradeIx(
  program: Program<Depthguard>,
  a: GuardAccounts,
  tradeId: bigint,
): Promise<TransactionInstruction> {
  return program.methods
    .finalizeTrade(new BN(tradeId.toString()))
    .accountsPartial({
      user: a.user,
      session: a.session ?? deriveSessionPda(program.programId, a.user, tradeId)[0],
      outputTokenAccount: a.outputTokenAccount,
      outputMint: a.outputMint,
      tokenProgram: a.tokenProgram,
    })
    .instruction();
}

export interface SwapParts {
  computeBudget?: TransactionInstruction[];
  /** Must run before begin_trade: e.g. creating the output token account. */
  setup?: TransactionInstruction[];
  swap: TransactionInstruction[];
  /** Runs after finalize_trade: e.g. closing a wSOL account. */
  cleanup?: TransactionInstruction[];
}

/**
 * Canonical guarded order:
 *   compute budget → setup → begin_trade → swap → finalize_trade → cleanup
 *
 * Setup goes before begin_trade because begin_trade reads the output token
 * account, which setup may create. Cleanup goes after finalize_trade because
 * it may close the output account (wSOL unwrap) before it can be measured.
 */
export function orderGuardedInstructions(
  begin: TransactionInstruction,
  finalize: TransactionInstruction,
  parts: SwapParts,
): TransactionInstruction[] {
  return [
    ...(parts.computeBudget ?? []),
    ...(parts.setup ?? []),
    begin,
    ...parts.swap,
    finalize,
    ...(parts.cleanup ?? []),
  ];
}

// ---------------------------------------------------------------------------
// Jupiter Swap API V2 GET /build (https://api.jup.ag/swap/v2/build).
// The managed /order + /execute flow cannot carry custom instructions:
// Jupiter's /execute validates the transaction against what it issued.

export interface JupiterInstruction {
  programId: string;
  accounts: { pubkey: string; isSigner: boolean; isWritable: boolean }[];
  data: string; // base64
}

export interface JupiterBuildResponse {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  routePlan: { swapInfo: { label?: string; ammKey?: string } }[];
  computeBudgetInstructions: JupiterInstruction[];
  setupInstructions: JupiterInstruction[];
  swapInstruction: JupiterInstruction;
  cleanupInstruction: JupiterInstruction | null;
  otherInstructions: JupiterInstruction[];
  tipInstruction: JupiterInstruction | null;
  addressesByLookupTableAddress: Record<string, string[]>;
  transactionVersion?: number;
}

export function toInstruction(ix: JupiterInstruction): TransactionInstruction {
  return new TransactionInstruction({
    programId: new PublicKey(ix.programId),
    keys: ix.accounts.map((a) => ({ pubkey: new PublicKey(a.pubkey), isSigner: a.isSigner, isWritable: a.isWritable })),
    data: Buffer.from(ix.data, 'base64'),
  });
}

export function lookupTablesFrom(build: JupiterBuildResponse): AddressLookupTableAccount[] {
  return Object.entries(build.addressesByLookupTableAddress).map(
    ([key, addresses]) =>
      new AddressLookupTableAccount({
        key: new PublicKey(key),
        state: {
          deactivationSlot: BigInt('18446744073709551615'),
          lastExtendedSlot: 0,
          lastExtendedSlotStartIndex: 0,
          authority: undefined,
          addresses: addresses.map((a) => new PublicKey(a)),
        },
      }),
  );
}

export interface ComposeJupiterOptions {
  user: PublicKey;
  tradeId: bigint;
  /** Owner program of the output mint. */
  outputTokenProgram: PublicKey;
  /** The user's output token account (normally the ATA Jupiter's setup creates). */
  outputTokenAccount: PublicKey;
  /** Defaults to Jupiter's otherAmountThreshold; pass a stricter value to tighten. */
  minimumOutput?: bigint;
  /** /build omits the CU limit; simulate and set ~1.2x the measured units. */
  computeUnitLimit: number;
  recentBlockhash: string;
}

export async function composeJupiterGuardedTransaction(
  program: Program<Depthguard>,
  build: JupiterBuildResponse,
  o: ComposeJupiterOptions,
): Promise<VersionedTransaction> {
  if (build.swapMode !== 'ExactIn') throw new Error('Only ExactIn swaps have a fixed minimum output');
  if (build.transactionVersion !== undefined && build.transactionVersion !== 0) {
    throw new Error('Request transactionVersion=0: lookup tables are only returned for v0');
  }
  const minimumOutput = o.minimumOutput ?? BigInt(build.otherAmountThreshold);
  const guard: GuardAccounts = {
    user: o.user,
    outputMint: new PublicKey(build.outputMint),
    outputTokenAccount: o.outputTokenAccount,
    tokenProgram: o.outputTokenProgram,
  };
  const instructions = orderGuardedInstructions(
    await beginTradeIx(program, guard, o.tradeId, minimumOutput),
    await finalizeTradeIx(program, guard, o.tradeId),
    {
      computeBudget: [
        ComputeBudgetProgram.setComputeUnitLimit({ units: o.computeUnitLimit }),
        ...build.computeBudgetInstructions.map(toInstruction),
      ],
      setup: build.setupInstructions.map(toInstruction),
      swap: [toInstruction(build.swapInstruction)],
      cleanup: [
        ...(build.cleanupInstruction ? [toInstruction(build.cleanupInstruction)] : []),
        ...build.otherInstructions.map(toInstruction),
        ...(build.tipInstruction ? [toInstruction(build.tipInstruction)] : []),
      ],
    },
  );
  const message = new TransactionMessage({
    payerKey: o.user,
    recentBlockhash: o.recentBlockhash,
    instructions,
  }).compileToV0Message(lookupTablesFrom(build));
  try {
    message.serialize();
  } catch (e) {
    if (e instanceof RangeError) {
      throw new Error(
        `Guarded transaction exceeds 1232 bytes. Request the route with a lower maxBytes ` +
          `(DepthGuard needs ~${GUARD_BYTES_BUDGET} bytes) or a lower maxAccounts.`,
      );
    }
    throw e;
  }
  return new VersionedTransaction(message);
}

/**
 * Bytes to reserve for DepthGuard when calling /build: pass
 * maxBytes = 1232 - GUARD_BYTES_BUDGET. Covers begin_trade, finalize_trade,
 * the compute-unit-limit instruction and the guard's extra static accounts
 * (session, program, event authority, instructions sysvar). Measured: 188
 * bytes on two live mainnet routes (tests/jupiter/fork.ts); 220 leaves margin.
 */
export const GUARD_BYTES_BUDGET = 220;

// ---------------------------------------------------------------------------
// Receipts. finalize_trade emits ExecutionReceipt via self-CPI, so it is read
// from inner instructions (not logs, which can be truncated).

export interface ExecutionReceipt {
  user: PublicKey;
  tradeId: bigint;
  outputMint: PublicKey;
  outputTokenAccount: PublicKey;
  initialBalance: bigint;
  finalBalance: bigint;
  receivedAmount: bigint;
  minimumOutput: bigint;
  slot: bigint;
}

export function parseExecutionReceipts(
  program: Program<Depthguard>,
  tx: VersionedTransactionResponse,
): ExecutionReceipt[] {
  if (tx.meta?.err) return [];
  const keys = tx.transaction.message.getAccountKeys({ accountKeysFromLookups: tx.meta?.loadedAddresses });
  const tag = utils.bytes.hex.decode('e445a52e51cb9a1d'); // Anchor EVENT_IX_TAG (LE)
  const receipts: ExecutionReceipt[] = [];
  for (const group of tx.meta?.innerInstructions ?? []) {
    for (const ix of group.instructions) {
      if (!keys.get(ix.programIdIndex)?.equals(program.programId)) continue;
      const data = Buffer.from(utils.bytes.bs58.decode(ix.data));
      if (!data.subarray(0, 8).equals(Buffer.from(tag))) continue;
      const event = program.coder.events.decode(data.subarray(8).toString('base64'));
      if (event?.name.toLowerCase() !== 'executionreceipt') continue;
      // The coder may return snake_case (IDL) or camelCase field names.
      const raw = event.data as Record<string, any>;
      const f = (snake: string) => raw[snake] ?? raw[snake.replace(/_(.)/g, (_, c: string) => c.toUpperCase())];
      const n = (snake: string) => BigInt(f(snake).toString());
      receipts.push({
        user: f('user'),
        tradeId: n('trade_id'),
        outputMint: f('output_mint'),
        outputTokenAccount: f('output_token_account'),
        initialBalance: n('initial_balance'),
        finalBalance: n('final_balance'),
        receivedAmount: n('received_amount'),
        minimumOutput: n('minimum_output'),
        slot: n('slot'),
      });
    }
  }
  return receipts;
}
