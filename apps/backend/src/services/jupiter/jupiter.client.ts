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

export type JupiterOrder = z.infer<typeof jupiterOrderSchema>;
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
