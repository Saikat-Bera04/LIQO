import { z } from 'zod';

export const solanaAddressSchema = z
  .string()
  .min(32)
  .max(44)
  .regex(/^[1-9A-HJ-NP-Za-km-z]+$/, 'Invalid Solana base58 address');

export const baseUnitAmountSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Amount must be a positive integer string in base units');

export const riskEvaluateSchema = z.object({
  pair: z.string().min(3),
  tradeSizeUsd: z.number().positive(),
  slippageBps: z.number().int().min(1).max(5000).default(50),
});

export const quoteRequestSchema = z.object({
  inputMint: solanaAddressSchema,
  outputMint: solanaAddressSchema,
  amount: baseUnitAmountSchema,
  slippageBps: z.number().int().min(1).max(5000).default(50),
});

export const beginTradeSchema = z.object({
  trader: solanaAddressSchema,
  inputMint: solanaAddressSchema,
  outputMint: solanaAddressSchema,
  inAmount: baseUnitAmountSchema,
  minOutAmount: baseUnitAmountSchema,
  maxRiskScore: z.number().min(0).max(100).default(70),
});

export const finalizeTradeSchema = z.object({
  tradeId: z.string().min(1),
  actualOutAmount: z.string().regex(/^\d+$/),
  txSignature: z.string().min(32).optional(),
});

export const cancelTradeSchema = z.object({
  tradeId: z.string().min(1),
  reason: z.string().max(256).optional(),
});
