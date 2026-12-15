import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  SOLANA_RPC_URL: z.string().url().default('https://api.devnet.solana.com'),
  DEPTHGUARD_PROGRAM_ID: z
    .string()
    .default('DepthGuard111111111111111111111111111111111'),
  COINGECKO_API_URL: z.string().url().default('https://api.coingecko.com/api/v3'),
  COINGECKO_API_KEY: z.string().optional(),
  JUPITER_API_URL: z.string().url().default('https://quote-api.jup.ag/v6'),
});

export const env = envSchema.parse(process.env);
