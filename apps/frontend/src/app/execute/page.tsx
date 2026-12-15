import { GuardedTradeForm } from '@/components/trading/GuardedTradeForm';

export default function ExecutePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Guarded Execution</h1>
        <p className="mt-1 text-sm text-slate-400">
          Simulate price impact and risk thresholds before submitting an on-chain guarded trade.
        </p>
      </div>
      <GuardedTradeForm />
    </div>
  );
}
