import { z } from 'zod';
import { env } from '../../config/env.js';
import { requestJson } from '../../utils/http-client.js';

/*
 * Jupiter Swap API V2 (developers.jup.ag, verified 2026-12-15 against live responses):
 *   GET  /swap/v2/order   — quote; with `taker` also an unsigned transaction + requestId
 *   POST /swap/v2/execute — submit the user-signed transaction
 * Live responses carry both `priceImpact` (percent) and deprecated `priceImpactPct` (fraction).
 */

const optNum = z.number().nullable().optional();
const optStr = z.string().nullable().optional();

const routeStepSchema = z
  .object({
    percent: optNum,
    swapInfo: z
      .object({
        ammKey: z.string(),
        label: optStr,
        inputMint: z.string(),
        outputMint: z.string(),
        inAmount: z.string(),
        outAmount: z.string(),
      })
      .passthrough(),
  })
  .passthrough();

export const jupiterOrderSchema = z
  .object({
    inputMint: z.string(),
    outputMint: z.string(),
    inAmount: z.string().regex(/^\d+$/),
    outAmount: z.string().regex(/^\d+$/),
    otherAmountThreshold: z.string().regex(/^\d+$/),
    slippageBps: optNum,
    priceImpact: optNum,
    priceImpactPct: optStr,
    routePlan: z.array(routeStepSchema).default([]),
    router: optStr,
    transaction: optStr,
    requestId: z.string().min(1),
    lastValidBlockHeight: z.union([z.string(), z.number()]).nullable().optional(),
    inUsdValue: optNum,
    outUsdValue: optNum,
    taker: optStr,
    errorCode: optNum,
    errorMessage: optStr,
    expireAt: optStr,
  })
  .passthrough();

export const jupiterExecuteSchema = z
  .object({
    status: z.enum(['Success', 'Failed']),
    signature: optStr,
    slot: z.union([z.string(), z.number()]).nullable().optional(),
    code: optNum,
    error: optStr,
    totalInputAmount: optStr,
    totalOutputAmount: optStr,
  })
  .passthrough();

/*
 * GET /swap/v2/build — raw instructions instead of a finished transaction, so
 * DepthGuard's begin/finalize instructions can be placed around the swap.
 * Shape verified against a live response (tests/fixtures/jupiter/build-sol-usdc.json).
 */
const instructionSchema = z.object({
  programId: z.string(),
  accounts: z.array(z.object({ pubkey: z.string(), isSigner: z.boolean(), isWritable: z.boolean() })),
  data: z.string(),
});

export const jupiterBuildSchema = z
  .object({
    inputMint: z.string(),
    outputMint: z.string(),
    inAmount: z.string().regex(/^\d+$/),
    outAmount: z.string().regex(/^\d+$/),
    otherAmountThreshold: z.string().regex(/^\d+$/),
    swapMode: z.string(),
    slippageBps: optNum,
    priceImpactPct: optStr,
    routePlan: z.array(routeStepSchema).default([]),
    computeBudgetInstructions: z.array(instructionSchema),
    setupInstructions: z.array(instructionSchema),
    swapInstruction: instructionSchema,
    cleanupInstruction: instructionSchema.nullable(),
    otherInstructions: z.array(instructionSchema),
    tipInstruction: instructionSchema.nullable().optional(),
    addressesByLookupTableAddress: z.record(z.array(z.string())),
    transactionVersion: z.number().optional(),
  })
  .passthrough();

export type JupiterOrder = z.infer<typeof jupiterOrderSchema>;
export type JupiterBuild = z.infer<typeof jupiterBuildSchema>;
export type JupiterInstruction = z.infer<typeof instructionSchema>;
export type JupiterExecute = z.infer<typeof jupiterExecuteSchema>;

export interface OrderParams {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
  taker?: string;
}

export class JupiterClient {
  private headers(): Record<string, string> {
    return env.JUPITER_API_KEY ? { 'x-api-key': env.JUPITER_API_KEY } : {};
  }

  order(p: OrderParams): Promise<JupiterOrder> {
    const url = new URL(`${env.JUPITER_API_URL}/order`);
    url.searchParams.set('inputMint', p.inputMint);
    url.searchParams.set('outputMint', p.outputMint);
    url.searchParams.set('amount', p.amount);
    if (p.slippageBps !== undefined) url.searchParams.set('slippageBps', String(p.slippageBps));
    if (p.taker) url.searchParams.set('taker', p.taker);
    return requestJson({ serviceName: 'Jupiter', url: url.toString(), headers: this.headers(), schema: jupiterOrderSchema, retry: true });
  }

  /** Raw instructions for `taker`; `maxBytes` leaves room for instructions we add. */
  build(p: OrderParams & { taker: string; maxBytes: number }): Promise<JupiterBuild> {
    const url = new URL(`${env.JUPITER_API_URL}/build`);
    url.searchParams.set('inputMint', p.inputMint);
    url.searchParams.set('outputMint', p.outputMint);
    url.searchParams.set('amount', p.amount);
    url.searchParams.set('taker', p.taker);
    url.searchParams.set('maxBytes', String(p.maxBytes));
    if (p.slippageBps !== undefined) url.searchParams.set('slippageBps', String(p.slippageBps));
    return requestJson({ serviceName: 'Jupiter', url: url.toString(), headers: this.headers(), schema: jupiterBuildSchema, retry: true });
  }

  /** Never retried: a resend could double-submit. */
  execute(signedTransaction: string, requestId: string): Promise<JupiterExecute> {
    return requestJson({
      serviceName: 'Jupiter',
      url: `${env.JUPITER_API_URL}/execute`,
      method: 'POST',
      headers: this.headers(),
      body: { signedTransaction, requestId },
      schema: jupiterExecuteSchema,
      retry: false,
    });
  }
}

export const jupiterClient = new JupiterClient();
