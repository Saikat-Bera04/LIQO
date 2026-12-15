import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalSecret = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  UPSTREAM_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),

  // CoinGecko Onchain DEX API. Plan decides base URL + auth header.
  COINGECKO_API_KEY: optionalSecret,
  COINGECKO_PLAN: z.enum(['demo', 'pro']).default('demo'),
  COINGECKO_API_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),

  // Jupiter Swap API V2. Key is optional (keyless = 0.5 req/s).
  JUPITER_API_URL: z.string().url().default('https://api.jup.ag/swap/v2'),
  JUPITER_API_KEY: optionalSecret,

  // Helius RPC URL (contains the API key — never logged). Falls back to public RPC.
  HELIUS_RPC_URL: optionalSecret.pipe(z.string().url().optional()),
  SOLANA_RPC_URL: z.string().url().default('https://api.mainnet-beta.solana.com'),

  // Devnet RPC for guarded devnet swaps (Orca devnet pool; Jupiter has no devnet).
  DEVNET_RPC_URL: z.string().url().default('https://api.devnet.solana.com'),

  // DepthGuard program. Guarded mode is offered only when this program is deployed
  // (executable) on the cluster behind the RPC above.
  DEPTHGUARD_PROGRAM_ID: z.string().min(32).max(44).default('6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc'),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export function coingeckoBaseUrl(e: Env = env): string {
  if (e.COINGECKO_API_URL) return e.COINGECKO_API_URL.replace(/\/$/, '');
  return e.COINGECKO_PLAN === 'pro'
    ? 'https://pro-api.coingecko.com/api/v3'
    : 'https://api.coingecko.com/api/v3';
}

export function coingeckoAuthHeader(e: Env = env): string {
  return e.COINGECKO_PLAN === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';
}
