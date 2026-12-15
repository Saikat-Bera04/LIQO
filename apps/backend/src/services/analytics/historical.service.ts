import { Decimal } from '../../utils/decimal.js';
import { coinGeckoService, type CoinGeckoService } from '../coingecko/coingecko.service.js';
import type { OhlcvTimeframe } from '../coingecko/coingecko.client.js';

export class HistoricalService {
  constructor(private readonly cg: CoinGeckoService = coinGeckoService) {}

  /** USD candles for `mint` in a pool (oldest → newest). */
  usdCandles(poolAddress: string, mint: string, timeframe: OhlcvTimeframe, aggregate: number, limit: number) {
    return this.cg.ohlcv(poolAddress, timeframe, { aggregate, limit, currency: 'usd', token: mint });
  }

  /** Pair exchange-rate candles (base priced in quote) — what a swap is actually exposed to. */
  pairCandles(poolAddress: string, timeframe: OhlcvTimeframe, aggregate: number, limit: number) {
    return this.cg.ohlcv(poolAddress, timeframe, { aggregate, limit, currency: 'token' });
  }

  async tradeSummary(poolAddress: string) {
    const { value: trades, fetchedAt, cached } = await this.cg.trades(poolAddress);
    const withVolume = trades.filter((t) => t.volumeUsd !== null);
    return {
      poolAddress,
      fetchedAt,
      cached,
      count: trades.length,
      buys: trades.filter((t) => t.kind === 'buy').length,
      sells: trades.filter((t) => t.kind === 'sell').length,
      volumeUsd: withVolume.reduce((a, t) => a.plus(t.volumeUsd!), new Decimal(0)).toString(),
      tradesMissingVolume: trades.length - withVolume.length,
      oldest: trades.at(-1)?.blockTimestamp ?? null,
      newest: trades[0]?.blockTimestamp ?? null,
      limitation: 'Most recent ≤300 trades from the last 24h (cursor pagination requires a paid CoinGecko plan).',
    };
  }
}

export const historicalService = new HistoricalService();
