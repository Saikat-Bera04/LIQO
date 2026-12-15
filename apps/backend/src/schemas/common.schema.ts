import { z } from 'zod';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
const U64_MAX = 18446744073709551615n;

export const solanaAddress = z.string().trim().min(32).max(44).regex(BASE58, 'Invalid Solana base58 address');

export const signature = z.string().trim().min(64).max(88).regex(BASE58, 'Invalid transaction signature');

export const baseUnitAmount = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, 'Amount must be a positive integer string in base units')
  .refine((v) => !/^\d+$/.test(v) || BigInt(v) <= U64_MAX, 'Amount exceeds u64');

export const slippageBps = z.number().int().min(0).max(10_000).optional();

export const pageQuery = z.object({ page: z.coerce.number().int().min(1).max(10).default(1) });

const swapFields = { inputMint: solanaAddress, outputMint: solanaAddress, amount: baseUnitAmount, slippageBps };
const distinctMints = (b: { inputMint: string; outputMint: string }) => b.inputMint !== b.outputMint;
const distinctMintsError = { message: 'inputMint and outputMint must differ', path: ['outputMint'] };

export const swapBody = z.object(swapFields).strict().refine(distinctMints, distinctMintsError);

/** Mainnet uses Jupiter; devnet (guarded only) uses Orca's devnet pool. */
export const cluster = z.enum(['mainnet', 'devnet']).default('mainnet');

export const clusterSwapBody = z
  .object({ ...swapFields, cluster })
  .strict()
  .refine(distinctMints, distinctMintsError);
