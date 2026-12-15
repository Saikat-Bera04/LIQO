import { marketService } from '../market/market.service.js';

export class AnalyticsService {
  getOverview() {
    const markets = marketService.getMarkets();
    const pools = marketService.getPoolDepthMetrics();
    const totalTvlUsd = markets.reduce((sum, m) => sum + m.tvlUsd, 0);
    const totalVolume24hUsd = markets.reduce((sum, m) => sum + m.volume24hUsd, 0);

    return {
      totalMarkets: markets.length,
      totalPools: pools.length,
      totalTvlUsd,
      totalVolume24hUsd,
      averageRiskScore:
        markets.length > 0
          ? Math.round(markets.reduce((sum, m) => sum + m.riskScore, 0) / markets.length)
          : 0,
      updatedAt: new Date().toISOString(),
    };
  }
}

export const analyticsService = new AnalyticsService();
