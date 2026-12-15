import { ExternalLink } from 'lucide-react';
import type { TradeRecord } from '@/types/trade';
import { formatTimestamp } from '@/lib/format';
import { getExplorerTxUrl } from '@/lib/solana';
import { EmptyState } from '@/components/common/EmptyState';

export function TransactionTable({
  trades,
  onSelectTrade,
}: {
  trades: TradeRecord[];
  onSelectTrade?: (trade: TradeRecord) => void;
}) {
  if (trades.length === 0) {
    return (
      <EmptyState
        title="No verified transactions"
        description="Only on-chain verified transactions from Phase 4 Helius RPC verification are displayed as completed."
      />
    );
  }

  return (
    <div className="liqo-box overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[#0D0D0C]/10 text-[11px] uppercase tracking-wider text-[#0D0D0C]/55">
          <tr>
            <th className="px-4 py-2.5">Timestamp</th>
            <th className="px-4 py-2.5">Input</th>
            <th className="px-4 py-2.5">Output</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5 text-right">Explorer</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0D0D0C]/10 font-mono tabular-nums">
          {trades.map((t) => (
            <tr
              key={t.id}
              onClick={() => onSelectTrade?.(t)}
              className="cursor-pointer hover:bg-white/60"
            >
              <td className="px-4 py-2.5 text-[#0D0D0C]/60">
                {formatTimestamp(t.updatedAt)}
              </td>
              <td className="px-4 py-2.5 text-[#0D0D0C]">{t.inAmount}</td>
              <td className="px-4 py-2.5 text-[#0D0D0C]">
                {t.actualOutAmount ?? t.minOutAmount}
              </td>
              <td className="px-4 py-2.5">{t.status}</td>
              <td className="px-4 py-2.5 text-right">
                {t.txSignature ? (
                  <a
                    href={getExplorerTxUrl(t.txSignature)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0D0D0C] underline"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-[#0D0D0C]/40">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
