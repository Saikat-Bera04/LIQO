import { ExternalLink } from 'lucide-react';
import type { ExecutionPhase, Receipt } from '@/types/trade';
import { getExplorerTxUrl } from '@/lib/solana';
import { useNetworkStore } from '@/stores/network.store';

interface ExecutionStatusProps {
  phase: ExecutionPhase;
  txSignature: string | null;
  receipt: Receipt | null;
  error: string | null;
}

const PHASE_LABELS: Record<ExecutionPhase, string> = {
  idle: 'Ready',
  quoting: 'Fetching executable quote…',
  awaiting_confirmation: 'Awaiting explicit user confirmation',
  building_order: 'Building transaction…',
  awaiting_wallet_signature: 'Awaiting wallet signature…',
  submitting: 'Submitting signed transaction…',
  verifying: 'Verifying on-chain balance delta…',
  verified: 'Verified on Solana',
  failed: 'Execution halted / failed',
};

export function ExecutionStatus({ phase, txSignature, receipt, error }: ExecutionStatusProps) {
  const cluster = useNetworkStore((s) => s.cluster);
  return (
    <div className="liqo-box p-4 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[#0D0D0C]/60">Execution Status</span>
        <span className="font-mono font-medium text-[#0D0D0C]">
          {PHASE_LABELS[phase]}
        </span>
      </div>

      {txSignature ? (
        <div className="mt-2 flex items-center justify-between border-t border-[#0D0D0C]/10 pt-2">
          <span className="text-[#0D0D0C]/60">Signature</span>
          <a
            href={getExplorerTxUrl(txSignature, cluster)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[#0D0D0C] underline"
          >
            {txSignature.slice(0, 12)}…
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ) : null}

      {receipt ? (
        <dl className="mt-2 space-y-1 border-t border-[#0D0D0C]/10 pt-2 font-mono text-[11px]">
          <div className="flex justify-between">
            <dt className="text-[#0D0D0C]/60">On-chain status</dt>
            <dd className="text-[#0D0D0C]">
              {receipt.status} ({receipt.confirmationStatus ?? '—'})
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#0D0D0C]/60">Received (base units)</dt>
            <dd className="font-semibold text-[#15803d]">{receipt.outputDelta?.delta ?? '—'}</dd>
          </div>
          {receipt.guard ? (
            <>
              <div className="flex justify-between">
                <dt className="text-[#0D0D0C]/60">DepthGuard receipt</dt>
                <dd className="text-[#15803d]">trade {receipt.guard.tradeId.slice(0, 8)}… (on-chain)</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#0D0D0C]/60">Guard: received / minimum</dt>
                <dd className="text-[#0D0D0C]">
                  {receipt.guard.receivedAmount} / {receipt.guard.minimumOutput}
                </dd>
              </div>
            </>
          ) : null}
          {receipt.realizedExecutionDeviationPct !== null ? (
            <div className="flex justify-between">
              <dt className="text-[#0D0D0C]/60">Vs quoted output</dt>
              <dd className="text-[#0D0D0C]">{receipt.realizedExecutionDeviationPct.toFixed(4)}%</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {error ? <p className="mt-2 text-[#b91c1c]">{error}</p> : null}
    </div>
  );
}
