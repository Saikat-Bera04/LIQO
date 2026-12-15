'use client';

import { MarketTable } from '@/components/market/MarketTable';
import { useMarkets } from '@/hooks/useMarkets';

export default function MarketsPage() {
  const { markets, loading, error } = useMarkets();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Markets</h1>
        <p className="mt-1 text-sm text-slate-400">
          Live Solana pairs with liquidity depth and composite risk ratings.
        </p>
      </div>
      {loading ? <p className="text-sm text-slate-400">Loading markets...</p> : null}
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      {!loading && !error ? <MarketTable markets={markets} /> : null}
    </div>
  );
}
