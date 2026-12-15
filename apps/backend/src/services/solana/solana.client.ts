import { z, type ZodType, type ZodTypeDef } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { requestJson } from '../../utils/http-client.js';

/**
 * Minimal Solana JSON-RPC client (Helius when HELIUS_RPC_URL is set, public RPC otherwise).
 * Mostly reads. sendTransaction is used only by GuardService.submit, for a wallet-signed transaction identical to the one issued.
 * The RPC URL can contain an API key — it is never logged or returned.
 */
export class SolanaClient {
  constructor(private readonly url: string = env.HELIUS_RPC_URL ?? env.SOLANA_RPC_URL) {}

  get provider(): 'helius' | 'public-rpc' {
    return this.url.includes('helius') ? 'helius' : 'public-rpc';
  }

  async call<T>(method: string, params: unknown[], result: ZodType<T, ZodTypeDef, unknown>): Promise<T> {
    const envelope = z.object({
      result: z.unknown().optional(),
      error: z.object({ code: z.number(), message: z.string() }).optional(),
    });
    const res = await requestJson({
      serviceName: `Solana RPC (${this.provider})`,
      url: this.url,
      method: 'POST',
      body: { jsonrpc: '2.0', id: 1, method, params },
      schema: envelope,
      retry: true,
    });
    if (res.error) {
      throw new AppError(502, `Solana RPC ${method} failed: ${res.error.message}`, 'RPC_ERROR', { rpcCode: res.error.code });
    }
    const parsed = result.safeParse(res.result);
    if (!parsed.success) {
      throw new AppError(502, `Solana RPC ${method} returned an unexpected shape`, 'UPSTREAM_MALFORMED_RESPONSE', {
        issues: parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    return parsed.data;
  }
}

export const solanaClient = new SolanaClient();
