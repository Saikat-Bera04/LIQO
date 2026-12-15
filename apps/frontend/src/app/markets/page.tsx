'use client';

import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { DataFreshness } from '@/components/common/DataFreshness';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PoolTable } from '@/components/liquidity/PoolTable';
import { useMarketData } from '@/hooks/useMarketData';
import { useApi } from '@/hooks/useApi';
import { usePoolData } from '@/hooks/usePoolData';
import { marketService } from '@/services/market.service';
import { useMarketStore } from '@/stores/market.store';
import { formatAddress } from '@/lib/format';

export default function MarketsPage() {
  const router = useRouter();
  const { tokens } = useMarketData();
  const { searchQuery, setSearchQuery, selectedBaseMint, setSelectedBaseMint } = useMarketStore();
  const { pools, provenance, loading, error, reload } = usePoolData(selectedBaseMint);
  const selected = tokens.find((t) => t.mint === selectedBaseMint);
  const market = useApi(() => marketService.getTokenMarket(selectedBaseMint), `market:${selectedBaseMint}`);
  const excluded = market.data
    ? Object.fromEntries(market.data.summary.excludedPools.map((p) => [p.address, p.reason]))
    : undefined;

  const filteredTokens = tokens.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.symbol.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.mint.toLowerCase().includes(q)
    );
  });

  const handleSelectToken = (mint: string) => {
    setSelectedBaseMint(mint);
    router.push('/analytics');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">
            Solana Markets &amp; Pool Discovery
          </h1>
          <p className="text-xs text-[#0D0D0C]/60">
            Select a supported Solana asset to inspect pool liquidity and quantitative risk analytics.
          </p>
        </div>
        <DataFreshness provenance={provenance} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-[#0D0D0C]/45" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search symbol, name, or mint…"
          className="w-full rounded-full border border-[#0D0D0C]/15 bg-white py-2 pl-9 pr-4 text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
        />
      </div>

      <div className="liqo-box overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#0D0D0C]/10 text-[11px] uppercase tracking-wider text-[#0D0D0C]/55">
              <tr>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Mint Address</th>
                <th className="px-4 py-3 text-right">Decimals</th>
                <th className="px-4 py-3 text-right">Pools</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0D0D0C]/10">
              {filteredTokens.map((t) => (
                <tr key={t.mint} className="hover:bg-white/60">
                  <td className="px-4 py-3 font-medium text-[#0D0D0C]">
                    {t.symbol}{' '}
                    <span className="text-[#0D0D0C]/55">· {t.name}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#0D0D0C]/65">
                    {formatAddress(t.mint, 8)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0D0D0C]">
                    {t.decimals}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedBaseMint(t.mint)}
                      className={`text-[11px] underline ${t.mint === selectedBaseMint ? 'font-semibold text-[#0D0D0C]' : 'text-[#0D0D0C]/55'}`}
                    >
                      {t.mint === selectedBaseMint ? 'Showing' : 'Show pools'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSelectToken(t.mint)}
                      className="rounded-full border border-[#0D0D0C]/20 bg-white px-3 py-1 text-[11px] font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C] hover:bg-[#0D0D0C] hover:text-[#FBF6EF]"
                    >
                      Open Analytics
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Observed Liquidity Pools · {selected?.symbol ?? 'token'} (top 20 by 24h volume)
        </h2>
        {loading ? <LoadingState label="Loading pools…" /> : null}
        {error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
        {!loading && !error ? <PoolTable pools={pools} excluded={excluded} /> : null}
      </div>
    </div>
  );
}
