'use client';

import { tradeService } from '@/services/trade.service';
import { useApi } from '@/hooks/useApi';
import type { LocalTradeRecord } from '@/lib/history';
import { getExplorerTxUrl } from '@/lib/solana';

/** Re-verifies the selected trade on-chain every time it is opened. */
export function ExecutionReceipt({ trade }: { trade: LocalTradeRecord | null }) {
  const { data, loading, error } = useApi(
    trade
      ? () =>
          tradeService.receipt({
            signature: trade.signature,
            owner: trade.owner,
            inputMint: trade.inputMint,
            outputMint: trade.outputMint,
            requestId: trade.requestId,
            cluster: trade.cluster ?? 'mainnet',
          })
      : null,
    trade?.signature ?? 'none'
  );

  if (!trade) {
    return (
      <div className="liqo-box p-4 text-xs text-[#0D0D0C]/65">
        Select a transaction to verify its execution receipt on-chain.
      </div>
    );
  }

  const r = data?.receipt;
  const rows: [string, string][] = r
    ? [
        ['Status', `${r.status} (${r.confirmationStatus ?? '—'})`],
        ['Signed by owner', r.ownerSigned === null ? '—' : r.ownerSigned ? 'yes' : 'no'],
        ['Quoted output', trade.quotedOutAmount],
        ['Minimum output', trade.minOutAmount],
        ['Actual received', r.outputDelta?.delta ?? 'unverified'],
        ['Input change', r.inputDelta?.delta ?? '—'],
        ['Vs quoted', r.realizedExecutionDeviationPct === null ? '—' : `${r.realizedExecutionDeviationPct.toFixed(4)}%`],
        ['Network fee (lamports)', r.feeLamports?.toString() ?? '—'],
      ]
    : [];

  return (
    <div className="liqo-box liqo-box-sage p-4 text-xs">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Execution Receipt (base units)
      </h2>
      {loading ? <p className="text-[#0D0D0C]/60">Verifying on-chain…</p> : null}
      {error ? <p className="text-[#b91c1c]">{error}</p> : null}
      <dl className="divide-y divide-[#0D0D0C]/10 font-mono">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-2">
            <dt className="text-[#0D0D0C]/60">{label}</dt>
            <dd className="text-right text-[#0D0D0C]">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Solana Explorer</dt>
          <dd>
            <a href={getExplorerTxUrl(trade.signature, trade.cluster)} target="_blank" rel="noreferrer" className="underline">
              {trade.signature.slice(0, 14)}…
            </a>
          </dd>
        </div>
      </dl>
    </div>
  );
}
