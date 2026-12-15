'use client';

import { RefreshCw } from 'lucide-react';
import { DataFreshness } from '@/components/common/DataFreshness';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { useMarketData } from '@/hooks/useMarketData';
import { useMarketStore } from '@/stores/market.store';
import { MarketStats } from './MarketStats';
import { TokenSelector } from './TokenSelector';
import { TokenHeader } from '@/components/market/TokenHeader';
import { PriceChart } from '@/components/market/PriceChart';
import { MarketMetrics } from '@/components/market/MarketMetrics';

export function MarketOverview() {
  const { tokens, markets, provenance, loading, error, reload } = useMarketData();
  const { selectedBaseMint } = useMarketStore();

  const selectedToken =
    tokens.find((t) => t.mint === selectedBaseMint) ?? tokens[0] ?? null;
  const activeMarket =
    markets.find((m) => m.baseToken.mint === selectedBaseMint) ?? null;

  return (
    <div className="space-y-4">
      <div className="liqo-box flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">
          <TokenSelector tokens={tokens} />
          <DataFreshness provenance={provenance} />
        </div>
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C] hover:bg-[#0D0D0C] hover:text-[#FBF6EF]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {loading ? <LoadingState label="Fetching backend market intelligence…" /> : null}
      {error ? <ErrorState message={error} onRetry={reload} /> : null}

      {!loading && !error ? (
        <>
          <TokenHeader token={selectedToken} market={activeMarket} />
          <MarketStats market={activeMarket} />

          {!activeMarket ? (
            <EmptyState
              title="Live CoinGecko Onchain feed pending Phase 2"
              description={
                provenance?.note ??
                'Market metrics and OHLCV candles are marked unavailable until Phase 2 CoinGecko Onchain ingestion is connected. No synthetic data is displayed.'
              }
            />
          ) : null}

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <PriceChart candles={[]} intervalLabel="1H" />
            </div>
            <MarketMetrics market={activeMarket} />
          </div>
        </>
      ) : null}
    </div>
  );
}
