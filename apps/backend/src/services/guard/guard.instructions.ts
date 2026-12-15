import {
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  PublicKey,
  SYSVAR_INSTRUCTIONS_PUBKEY,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import type { JupiterBuild, JupiterInstruction } from '../jupiter/jupiter.client.js';

/*
 * DepthGuard instruction encoding without Anchor. Discriminators and account
 * order come from programs/depthguard/idl/depthguard.json; a unit test checks
 * they still match. Mirrors programs/depthguard/client/depthguard.ts.
 */
export const BEGIN_TRADE_DISCRIMINATOR = Buffer.from([5, 41, 101, 236, 176, 37, 195, 107]);
export const FINALIZE_TRADE_DISCRIMINATOR = Buffer.from([249, 179, 248, 98, 91, 94, 148, 86]);
export const EXECUTION_RECEIPT_DISCRIMINATOR = Buffer.from([70, 134, 188, 121, 115, 93, 217, 128]);
/** Anchor's event-CPI instruction tag (emit_cpi!). */
export const EVENT_IX_TAG = Buffer.from('e445a52e51cb9a1d', 'hex');

export const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
export const TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');

/** Bytes reserved for the guard when asking Jupiter for a route (measured 188; see the program README). */
export const GUARD_BYTES_BUDGET = 220;
export const MAX_TRANSACTION_BYTES = 1232;

export function u64Le(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(value);
  return buf;
}

export function sessionPda(programId: PublicKey, user: PublicKey, tradeId: bigint): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from('execution'), user.toBuffer(), u64Le(tradeId)], programId)[0];
}

export function eventAuthorityPda(programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from('__event_authority')], programId)[0];
}

export function associatedTokenAddress(owner: PublicKey, mint: PublicKey, tokenProgram: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([owner.toBuffer(), tokenProgram.toBuffer(), mint.toBuffer()], ASSOCIATED_TOKEN_PROGRAM_ID)[0];
}

export interface GuardAccounts {
  programId: PublicKey;
  user: PublicKey;
  outputMint: PublicKey;
  outputTokenAccount: PublicKey;
  tokenProgram: PublicKey;
  tradeId: bigint;
}

export function beginTradeIx(a: GuardAccounts, minimumOutput: bigint): TransactionInstruction {
  return new TransactionInstruction({
    programId: a.programId,
    keys: [
      { pubkey: a.user, isSigner: true, isWritable: true },
      { pubkey: sessionPda(a.programId, a.user, a.tradeId), isSigner: false, isWritable: true },
      { pubkey: a.outputTokenAccount, isSigner: false, isWritable: false },
      { pubkey: a.outputMint, isSigner: false, isWritable: false },
      { pubkey: SYSVAR_INSTRUCTIONS_PUBKEY, isSigner: false, isWritable: false },
      { pubkey: a.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.concat([BEGIN_TRADE_DISCRIMINATOR, u64Le(a.tradeId), u64Le(minimumOutput)]),
  });
}

export function finalizeTradeIx(a: GuardAccounts): TransactionInstruction {
  return new TransactionInstruction({
    programId: a.programId,
    keys: [
      { pubkey: a.user, isSigner: true, isWritable: true },
      { pubkey: sessionPda(a.programId, a.user, a.tradeId), isSigner: false, isWritable: true },
      { pubkey: a.outputTokenAccount, isSigner: false, isWritable: false },
      { pubkey: a.outputMint, isSigner: false, isWritable: false },
      { pubkey: a.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: eventAuthorityPda(a.programId), isSigner: false, isWritable: false },
      { pubkey: a.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.concat([FINALIZE_TRADE_DISCRIMINATOR, u64Le(a.tradeId)]),
  });
}

export function fromJupiterInstruction(ix: JupiterInstruction): TransactionInstruction {
  return new TransactionInstruction({
    programId: new PublicKey(ix.programId),
    keys: ix.accounts.map((k) => ({ pubkey: new PublicKey(k.pubkey), isSigner: k.isSigner, isWritable: k.isWritable })),
    data: Buffer.from(ix.data, 'base64'),
  });
}

/** A swap split around the guard: setup runs before begin_trade, cleanup after finalize_trade. */
export interface SwapParts {
  computeBudget: TransactionInstruction[];
  setup: TransactionInstruction[];
  swap: TransactionInstruction[];
  cleanup: TransactionInstruction[];
  lookupTables: AddressLookupTableAccount[];
}

export function jupiterSwapParts(build: JupiterBuild): SwapParts {
  return {
    computeBudget: build.computeBudgetInstructions.map(fromJupiterInstruction),
    setup: build.setupInstructions.map(fromJupiterInstruction),
    swap: [fromJupiterInstruction(build.swapInstruction)],
    cleanup: [
      ...(build.cleanupInstruction ? [fromJupiterInstruction(build.cleanupInstruction)] : []),
      ...build.otherInstructions.map(fromJupiterInstruction),
      ...(build.tipInstruction ? [fromJupiterInstruction(build.tipInstruction)] : []),
    ],
    lookupTables: Object.entries(build.addressesByLookupTableAddress).map(
      ([key, addresses]) =>
        new AddressLookupTableAccount({
          key: new PublicKey(key),
          state: {
            deactivationSlot: BigInt('18446744073709551615'),
            lastExtendedSlot: 0,
            lastExtendedSlotStartIndex: 0,
            authority: undefined,
            addresses: addresses.map((x) => new PublicKey(x)),
          },
        })
    ),
  };
}

export class GuardTransactionTooLarge extends Error {}

/**
 * compute budget → setup → begin_trade → swap → finalize_trade → cleanup.
 * Setup precedes begin_trade (it may create the output account); cleanup
 * follows finalize_trade (it may close the wSOL account before measurement).
 */
export function composeGuardedTransaction(
  parts: SwapParts,
  guard: GuardAccounts,
  o: { minimumOutput: bigint; computeUnitLimit: number; recentBlockhash: string }
): VersionedTransaction {
  const instructions = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: o.computeUnitLimit }),
    ...parts.computeBudget,
    ...parts.setup,
    beginTradeIx(guard, o.minimumOutput),
    ...parts.swap,
    finalizeTradeIx(guard),
    ...parts.cleanup,
  ];
  const message = new TransactionMessage({ payerKey: guard.user, recentBlockhash: o.recentBlockhash, instructions }).compileToV0Message(
    parts.lookupTables
  );
  const tx = new VersionedTransaction(message);
  try {
    tx.serialize();
  } catch (e) {
    if (e instanceof RangeError) throw new GuardTransactionTooLarge('Guarded transaction exceeds 1232 bytes');
    throw e;
  }
  return tx;
}
