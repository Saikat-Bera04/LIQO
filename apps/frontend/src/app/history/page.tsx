'use client';

import { useEffect, useState } from 'react';
import { ExecutionReceipt } from '@/components/history/ExecutionReceipt';
import { TransactionTable } from '@/components/history/TransactionTable';
import { loadTrades, type LocalTradeRecord } from '@/lib/history';

export default function HistoryPage() {
  const [trades, setTrades] = useState<LocalTradeRecord[]>([]);
  const [selected, setSelected] = useState<LocalTradeRecord | null>(null);

  useEffect(() => {
    setTrades(loadTrades());
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">Execution History &amp; Receipts</h1>
        <p className="text-xs text-[#0D0D0C]/60">
          Swaps submitted from this browser. Select one to re-verify it on-chain: status, balance changes and
          deviation from the quoted output.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <TransactionTable trades={trades} onSelectTrade={setSelected} />
        </div>
        <div className="xl:col-span-4">
          <ExecutionReceipt trade={selected} />
        </div>
      </div>
    </div>
  );
}
