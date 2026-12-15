import bs58 from 'bs58';
import { PublicKey } from '@solana/web3.js';
import { z } from 'zod';
import type { GuardReceipt } from '../../types/execution.types.js';
import type { ParsedTransaction } from '../solana/transaction.service.js';
import { EVENT_IX_TAG, EXECUTION_RECEIPT_DISCRIMINATOR } from './guard.instructions.js';

const innerSchema = z
  .array(
    z.object({
      instructions: z.array(z.object({ programId: z.string(), data: z.string().optional() }).passthrough()),
    })
  )
  .nullable()
  .optional();

/** 8 tag + 8 event discriminator + borsh(ExecutionReceipt) = 16 + 32+8+32+32+8+8+8+8+8. */
const EVENT_LEN = 16 + 144;

/**
 * ExecutionReceipt events emitted by `programId` in a successful transaction.
 * finalize_trade emits via self-CPI signed by the program's event-authority
 * PDA, so an inner instruction to the program carrying this tag cannot be
 * produced by another program in a transaction that succeeded.
 */
export function guardReceipts(tx: ParsedTransaction, programId: string): GuardReceipt[] {
  if (!tx.meta || tx.meta.err) return [];
  const inner = innerSchema.safeParse((tx.meta as Record<string, unknown>).innerInstructions);
  if (!inner.success || !inner.data) return [];
  const out: GuardReceipt[] = [];
  for (const group of inner.data) {
    for (const ix of group.instructions) {
      if (ix.programId !== programId || !ix.data) continue;
      const data = Buffer.from(bs58.decode(ix.data));
      if (data.length !== EVENT_LEN) continue;
      if (!data.subarray(0, 8).equals(EVENT_IX_TAG) || !data.subarray(8, 16).equals(EXECUTION_RECEIPT_DISCRIMINATOR)) continue;
      let o = 16;
      const key = () => new PublicKey(data.subarray(o, (o += 32))).toBase58();
      const u64 = () => data.readBigUInt64LE((o += 8) - 8).toString();
      out.push({
        programId,
        user: key(),
        tradeId: u64(),
        outputMint: key(),
        outputTokenAccount: key(),
        initialBalance: u64(),
        finalBalance: u64(),
        receivedAmount: u64(),
        minimumOutput: u64(),
        slot: u64(),
      });
    }
  }
  return out;
}
