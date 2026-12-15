import type { TradeRecord } from '@/types/trade';
import { getExplorerTxUrl } from '@/lib/solana';

export function ExecutionReceipt({ trade }: { trade: TradeRecord | null }) {
  if (!trade) {
    return (
      <div className="liqo-box p-4 text-xs text-[#0D0D0C]/65">
        Select a verified transaction to inspect its execution receipt and balance-delta verification.
      </div>
    );
  }

  return (
    <div className="liqo-box liqo-box-sage p-4 text-xs">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Execution Receipt
      </h2>
      <dl className="divide-y divide-[#0D0D0C]/10 font-mono">
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Trade ID</dt>
          <dd className="text-[#0D0D0C]">{trade.id}</dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Status</dt>
          <dd className="text-[#0D0D0C]">{trade.status}</dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Min Output</dt>
          <dd className="text-[#0D0D0C]">{trade.minOutAmount}</dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Actual Received</dt>
          <dd className="font-semibold text-[#15803d]">
            {trade.actualOutAmount ?? 'Unverified'}
          </dd>
        </div>
        {trade.txSignature ? (
          <div className="flex justify-between py-2">
            <dt className="text-[#0D0D0C]/60">Solana Explorer</dt>
            <dd>
              <a
                href={getExplorerTxUrl(trade.txSignature)}
                target="_blank"
                rel="noreferrer"
                className="text-[#0D0D0C] underline"
              >
                {trade.txSignature.slice(0, 14)}…
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
