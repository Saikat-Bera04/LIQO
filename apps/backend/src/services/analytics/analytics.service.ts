import { annualize, historicalVolatility, rollingVolatility } from '../../algorithms/volatility.js';
import { poolConcentration } from '../../algorithms/pool-concentration.js';
import { VOLATILITY } from '../../config/constants.js';
import { coinGeckoService, type CoinGeckoService } from '../coingecko/coingecko.service.js';
import type { OhlcvTimeframe } from '../coingecko/coingecko.client.js';
import { filterEligiblePools } from '../market/pool.service.js';
import { computeReferencePrice } from '../market/reference-price.service.js';
import { historicalService, type HistoricalService } from './historical.service.js';

const PERIODS_PER_YEAR: Record<OhlcvTimeframe, number> = { minute: 60 * 24 * 365, hour: 24 * 365, day: 365 };

export interface AnalyticsOptions {
  timeframe: OhlcvTimeframe;
  aggregate: number;
  window: number;
}

export class AnalyticsService {
  constructor(
    private readonly cg: CoinGeckoService = coinGeckoService,
    private readonly historical: HistoricalService = historicalService
  ) {}

  async tokenAnalytics(mint: string, opts: AnalyticsOptions) {
    const { value: pools, fetchedAt } = await this.cg.tokenPools(mint);
    const { eligible, excluded } = filterEligiblePools(pools);
    const referencePrice = computeReferencePrice(pools, mint, fetchedAt);

    // Deepest trustworthy pool supplies the price history.
    const primary = [...eligible].sort((a, b) => Number(b.liquidityUsd) - Number(a.liquidityUsd))[0] ?? null;

    let volatility: Record<string, unknown> = { missingReason: 'No eligible pool to source price history from' };
    let trades: unknown = null;

    if (primary) {
      const { value, fetchedAt: ohlcvAt, cached } = await this.historical.usdCandles(
        primary.address,
        mint,
        opts.timeframe,
        opts.aggregate,
        opts.window * 2 + 1 // enough for a rolling series of window+1 points
      );
      const closes = value.candles.map((c) => c.close);
      const hv = historicalVolatility(closes, { window: opts.window, minReturns: Math.min(VOLATILITY.minReturns, opts.window) });
      const periodsPerYear = PERIODS_PER_YEAR[opts.timeframe] / opts.aggregate;
      volatility = {
        ...hv,
        poolAddress: primary.address,
        frequency: `${opts.aggregate} ${opts.timeframe}`,
        priceSeries: 'USD close',
        annualized: hv.sigma !== null ? annualize(hv.sigma, periodsPerYear) : null,
        annualizationAssumption: `${periodsPerYear} periods/year (continuous 24/7 trading)`,
        rolling: rollingVolatility(closes, opts.window),
        candles: value.candles,
        droppedCandles: value.droppedRows,
        fetchedAt: ohlcvAt,
        cached,
      };
      trades = await this.historical.tradeSummary(primary.address);
    }

    return {
      mint,
      network: this.cg.network,
      fetchedAt,
      referencePrice,
      concentration: poolConcentration(eligible),
      primaryPool: primary,
      eligiblePools: eligible.length,
      excludedPools: excluded,
      volatility,
      trades,
    };
  }
}

export const analyticsService = new AnalyticsService();
