import { env } from '../../config/env.js';

export class CoinGeckoService {
  async getTokenPriceUsd(coingeckoId: string): Promise<number | null> {
    try {
      const headers: Record<string, string> = {};
      if (env.COINGECKO_API_KEY) {
        headers['x-cg-demo-api-key'] = env.COINGECKO_API_KEY;
      }
      const res = await fetch(
        `${env.COINGECKO_API_URL}/simple/price?ids=${encodeURIComponent(coingeckoId)}&vs_currencies=usd`,
        { headers }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as Record<string, { usd?: number }>;
      return data[coingeckoId]?.usd ?? null;
    } catch {
      return null;
    }
  }
}

export const coinGeckoService = new CoinGeckoService();
