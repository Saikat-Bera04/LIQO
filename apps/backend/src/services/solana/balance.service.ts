import { z } from 'zod';
import { WSOL_MINT } from '../../config/constants.js';
import { AppError } from '../../utils/errors.js';
import { solanaClient, type SolanaClient } from './solana.client.js';

const TOKEN_PROGRAMS = new Set([
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
]);

const tokenAccountsSchema = z.object({
  value: z.array(
    z.object({
      pubkey: z.string(),
      account: z.object({
        owner: z.string(),
        data: z.object({
          parsed: z.object({
            info: z.object({
              mint: z.string(),
              owner: z.string(),
              tokenAmount: z.object({ amount: z.string(), decimals: z.number().int() }).passthrough(),
            }).passthrough(),
          }).passthrough(),
        }).passthrough(),
      }).passthrough(),
    })
  ),
});

export class BalanceService {
  constructor(private readonly rpc: SolanaClient = solanaClient) {}

  async solBalance(owner: string) {
    const res = await this.rpc.call('getBalance', [owner, { commitment: 'confirmed' }], z.object({ value: z.number().int().nonnegative() }));
    return { owner, mint: WSOL_MINT, lamports: String(res.value), decimals: 9 };
  }

  /**
   * SPL / Token-2022 balance of `mint` held by `owner`. Accounts whose parsed
   * owner, mint or owning program don't match are rejected, not summed.
   */
  async tokenBalance(owner: string, mint: string) {
    const res = await this.rpc.call(
      'getTokenAccountsByOwner',
      [owner, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
      tokenAccountsSchema
    );
    let total = 0n;
    let decimals: number | null = null;
    const accounts: { address: string; amount: string }[] = [];
    for (const acc of res.value) {
      const info = acc.account.data.parsed.info;
      if (info.owner !== owner || info.mint !== mint || !TOKEN_PROGRAMS.has(acc.account.owner)) {
        throw new AppError(502, 'RPC returned a token account not owned by the requested wallet/mint', 'RPC_INCONSISTENT');
      }
      total += BigInt(info.tokenAmount.amount);
      decimals = info.tokenAmount.decimals;
      accounts.push({ address: acc.pubkey, amount: info.tokenAmount.amount });
    }
    return { owner, mint, amount: total.toString(), decimals, accounts };
  }
}

export const balanceService = new BalanceService();
