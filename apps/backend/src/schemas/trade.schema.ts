import { z } from 'zod';
import { baseUnitAmount, cluster, signature, slippageBps, solanaAddress } from './common.schema.js';

export const orderBody = z
  .object({ inputMint: solanaAddress, outputMint: solanaAddress, amount: baseUnitAmount, slippageBps, taker: solanaAddress })
  .strict()
  .refine((b) => b.inputMint !== b.outputMint, { message: 'inputMint and outputMint must differ', path: ['outputMint'] });

export const guardedOrderBody = z
  .object({ inputMint: solanaAddress, outputMint: solanaAddress, amount: baseUnitAmount, slippageBps, taker: solanaAddress, cluster })
  .strict()
  .refine((b) => b.inputMint !== b.outputMint, { message: 'inputMint and outputMint must differ', path: ['outputMint'] });

export const executeBody = z
  .object({
    signedTransaction: z.string().min(100).max(8_000).regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Must be base64'),
    requestId: z.string().min(1).max(128),
  })
  .strict();

export const receiptBody = z
  .object({
    signature,
    owner: solanaAddress,
    inputMint: solanaAddress,
    outputMint: solanaAddress,
    /** If given and still tracked, quoted/minimum outputs are taken from the issued order. */
    requestId: z.string().min(1).max(128).optional(),
    quotedOutAmount: baseUnitAmount.optional(),
    minOutAmount: baseUnitAmount.optional(),
    /** Ignored when requestId names a tracked guarded order (its cluster is used). */
    cluster,
  })
  .strict();
