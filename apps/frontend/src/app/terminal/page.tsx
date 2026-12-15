'use client';

import { MarketOverview } from '@/components/dashboard/MarketOverview';
import { TradePanel } from '@/components/trading/TradePanel';
import { useMarketData } from '@/hooks/useMarketData';

export default function TerminalPage() {
  const { tokens } = useMarketData();

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <div className="space-y-6 xl:col-span-8">
        <MarketOverview />
      </div>
      <div className="xl:col-span-4">
        <TradePanel tokens={tokens} />
      </div>
    </div>
  );
}
