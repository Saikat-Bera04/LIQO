export default function HistoryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Execution History</h1>
        <p className="mt-1 text-sm text-slate-400">
          Audit finalized, pending, and cancelled DepthGuard trade receipts.
        </p>
      </div>
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
        No guarded trades recorded in this session yet.
      </div>
    </div>
  );
}
