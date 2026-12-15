'use client';

import { useEffect, useState } from 'react';
import { ExecutionReceipt } from '@/components/history/ExecutionReceipt';
import { TransactionTable } from '@/components/history/TransactionTable';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { tradeService } from '@/services/trade.service';
import type { TradeRecord } from '@/types/trade';

export default function HistoryPage() {
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [selectedTrade, setSelectedTrade] = useState<TradeRecord | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    tradeService
      .listTrades()
      .then((res) => {
        if (!active) return;
        setTrades(res.trades);
        setNote(res.note ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load trade history.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">
          Execution History &amp; Receipts
        </h1>
        <p className="text-xs text-[#0D0D0C]/60">
          Verified Solana swap signatures, balance-delta checks, and execution deviation receipts.
        </p>
      </div>

      {note ? (
        <p className="liqo-box px-4 py-3 text-xs text-[#0D0D0C]/70">{note}</p>
      ) : null}

      {loading ? <LoadingState label="Loading verified execution history…" /> : null}
      {error ? <ErrorState message={error} /> : null}

      {!loading && !error ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <TransactionTable
              trades={trades}
              onSelectTrade={setSelectedTrade}
            />
          </div>
          <div className="xl:col-span-4">
            <ExecutionReceipt trade={selectedTrade} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
