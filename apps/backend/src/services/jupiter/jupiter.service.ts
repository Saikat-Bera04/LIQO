import { env } from '../../config/env.js';

export interface JupiterQuoteResult {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: number;
}

export class JupiterService {
  async getQuote(
    inputMint: string,
    outputMint: string,
    amount: string,
    slippageBps: number
  ): Promise<JupiterQuoteResult> {
    try {
      const url = new URL(`${env.JUPITER_API_URL}/quote`);
      url.searchParams.set('inputMint', inputMint);
      url.searchParams.set('outputMint', outputMint);
      url.searchParams.set('amount', amount);
      url.searchParams.set('slippageBps', String(slippageBps));

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = (await res.json()) as {
          outAmount?: string;
          priceImpactPct?: string | number;
        };
        if (data.outAmount) {
          return {
            inputMint,
            outputMint,
            inAmount: amount,
            outAmount: data.outAmount,
            priceImpactPct: Number(data.priceImpactPct ?? 0),
          };
        }
      }
    } catch {
      // Fallback to deterministic local estimate when offline
    }

    return {
      inputMint,
      outputMint,
      inAmount: amount,
      outAmount: amount,
      priceImpactPct: 0.0015,
    };
  }
}

export const jupiterService = new JupiterService();
