import { z } from 'zod';
import { WSOL_MINT } from '../../config/constants.js';
import type { TokenDelta } from '../../types/execution.types.js';
import { solanaClient, type SolanaClient } from './solana.client.js';

const tokenBalanceSchema = z
  .object({
    accountIndex: z.number().int(),
    mint: z.string(),
    owner: z.string().optional(),
    uiTokenAmount: z.object({ amount: z.string() }).passthrough(),
  })
  .passthrough();

export const parsedTransactionSchema = z
  .object({
    slot: z.number().int(),
    blockTime: z.number().int().nullable().optional(),
    meta: z
      .object({
        err: z.unknown(),
        fee: z.number().int(),
        preBalances: z.array(z.number()),
        postBalances: z.array(z.number()),
        preTokenBalances: z.array(tokenBalanceSchema).nullable().optional(),
        postTokenBalances: z.array(tokenBalanceSchema).nullable().optional(),
      })
      .passthrough()
      .nullable(),
    transaction: z
      .object({
        message: z
          .object({
            accountKeys: z.array(z.object({ pubkey: z.string(), signer: z.boolean() }).passthrough()),
          })
          .passthrough(),
      })
      .passthrough(),
  })
  .passthrough();

export type ParsedTransaction = z.infer<typeof parsedTransactionSchema>;

const statusSchema = z.object({
  value: z.array(
    z
      .object({
        slot: z.number().int(),
        err: z.unknown(),
        confirmationStatus: z.enum(['processed', 'confirmed', 'finalized']).nullable().optional(),
      })
      .passthrough()
      .nullable()
  ),
});

export type SignatureStatus = NonNullable<z.infer<typeof statusSchema>['value'][number]>;

export class TransactionService {
  constructor(private readonly rpc: SolanaClient = solanaClient) {}

  async status(signature: string): Promise<SignatureStatus | null> {
    const res = await this.rpc.call('getSignatureStatuses', [[signature], { searchTransactionHistory: true }], statusSchema);
    return res.value[0] ?? null;
  }

  /** maxSupportedTransactionVersion 1: Jupiter V2 can build v1 transactions (seen on mainnet). */
  transaction(signature: string): Promise<ParsedTransaction | null> {
    return this.rpc.call(
      'getTransaction',
      [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' }],
      parsedTransactionSchema.nullable()
    );
  }

  async health() {
    const started = Date.now();
    const [health, slot] = await Promise.all([
      this.rpc.call('getHealth', [], z.string()),
      this.rpc.call('getSlot', [{ commitment: 'confirmed' }], z.number().int()),
    ]);
    return { provider: this.rpc.provider, health, slot, latencyMs: Date.now() - started };
  }
}

export function ownerSigned(tx: ParsedTransaction, owner: string): boolean {
  return tx.transaction.message.accountKeys.some((k) => k.pubkey === owner && k.signer);
}

/** Σ(post − pre) over token accounts of `mint` whose owner is `owner` (absent = 0, so opened/closed accounts count). */
export function ownerTokenDelta(tx: ParsedTransaction, owner: string, mint: string): bigint {
  const sum = (list: z.infer<typeof tokenBalanceSchema>[] | null | undefined) =>
    (list ?? []).filter((b) => b.owner === owner && b.mint === mint).reduce((a, b) => a + BigInt(b.uiTokenAmount.amount), 0n);
  return sum(tx.meta?.postTokenBalances) - sum(tx.meta?.preTokenBalances);
}

/**
 * Owner's balance change for a mint. For SOL this is native lamports (with the
 * network fee added back when the owner paid it) plus any wrapped-SOL balance change.
 */
export function ownerDelta(tx: ParsedTransaction, owner: string, mint: string): TokenDelta | null {
  if (!tx.meta) return null;
  if (mint !== WSOL_MINT) {
    return { mint, delta: ownerTokenDelta(tx, owner, mint).toString(), method: 'SPL token balances owned by the wallet (post − pre)' };
  }
  const keys = tx.transaction.message.accountKeys;
  const idx = keys.findIndex((k) => k.pubkey === owner);
  if (idx < 0) return null;
  const pre = tx.meta.preBalances[idx];
  const post = tx.meta.postBalances[idx];
  if (pre === undefined || post === undefined) return null;
  let lamports = BigInt(post) - BigInt(pre);
  if (idx === 0) lamports += BigInt(tx.meta.fee); // fee payer is account 0
  const delta = lamports + ownerTokenDelta(tx, owner, WSOL_MINT);
  return {
    mint,
    delta: delta.toString(),
    method: 'native lamports (network fee excluded) + wrapped SOL; includes rent from token accounts opened/closed',
  };
}

export const transactionService = new TransactionService();
