import { ExternalLink } from 'lucide-react';
import { SUPPORTED_SOLANA_TOKENS } from '@depthguard/config';
import type { LocalTradeRecord } from '@/lib/history';
import { baseUnitsToDecimal, formatTimestamp } from '@/lib/format';
import { getExplorerTxUrl } from '@/lib/solana';
import { EmptyState } from '@/components/common/EmptyState';

const token = (mint: string) => SUPPORTED_SOLANA_TOKENS.find((t) => t.mint === mint);
const amount = (units: string, mint: string) => {
  const t = token(mint);
  return t ? `${baseUnitsToDecimal(units, t.decimals)} ${t.symbol}` : `${units} units`;
};

export function TransactionTable({
  trades,
  onSelectTrade,
}: {
  trades: LocalTradeRecord[];
  onSelectTrade?: (trade: LocalTradeRecord) => void;
}) {
  if (trades.length === 0) {
    return (
      <EmptyState
        title="No submitted swaps"
        description="Swaps you sign on the Execute page appear here and are verified on-chain when selected."
      />
    );
  }

  return (
    <div className="liqo-box overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[#0D0D0C]/10 text-[11px] uppercase tracking-wider text-[#0D0D0C]/55">
          <tr>
            <th className="px-4 py-2.5">Submitted</th>
            <th className="px-4 py-2.5">Paid</th>
            <th className="px-4 py-2.5">Quoted Output</th>
            <th className="px-4 py-2.5 text-right">Explorer</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0D0D0C]/10 font-mono tabular-nums">
          {trades.map((t) => (
            <tr key={t.signature} onClick={() => onSelectTrade?.(t)} className="cursor-pointer hover:bg-white/60">
              <td className="px-4 py-2.5 text-[#0D0D0C]/60">{formatTimestamp(t.submittedAt)}</td>
              <td className="px-4 py-2.5 text-[#0D0D0C]">{amount(t.inAmount, t.inputMint)}</td>
              <td className="px-4 py-2.5 text-[#0D0D0C]">{amount(t.quotedOutAmount, t.outputMint)}</td>
              <td className="px-4 py-2.5 text-right">
                <a
                  href={getExplorerTxUrl(t.signature, t.cluster)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[#0D0D0C] underline"
                >
                  View <ExternalLink className="h-3 w-3" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
