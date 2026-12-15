'use client';

import { MarketOverview } from '@/components/dashboard/MarketOverview';

/** Overview dashboard: market intelligence only. Swaps live on the Execute page. */
export default function TerminalPage() {
  return (
    <div className="space-y-6">
      <MarketOverview />
    </div>
  );
}
