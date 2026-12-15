'use client';

import { NETWORKS, type Cluster } from '@/lib/networks';
import { useNetworkStore } from '@/stores/network.store';
import { useExecutionStore, useQuoteStore, useTradeFormStore } from '@/stores/trade.store';

/** Mainnet (Jupiter, real funds) or Devnet (Orca devnet pool, test funds, DepthGuard always on). */
export function NetworkSwitch() {
  const { cluster, setCluster } = useNetworkStore();

  const choose = (next: Cluster) => {
    if (next === cluster) return;
    setCluster(next);
    const [base, quote] = NETWORKS[next].tokens;
    const form = useTradeFormStore.getState();
    form.setInputMint(base!.mint);
    form.setOutputMint(quote!.mint);
    form.setProtectionMode(NETWORKS[next].standardSwapAvailable ? 'standard_min_out' : 'anchor_guard');
    const q = useQuoteStore.getState();
    q.setQuote(null);
    q.setQuoteError(null);
    q.setRisk(null);
    useExecutionStore.getState().resetExecution();
  };

  return (
    <div role="radiogroup" aria-label="Solana network" className="flex rounded-full border border-[#0D0D0C]/15 bg-white p-0.5 text-[11px]">
      {(Object.keys(NETWORKS) as Cluster[]).map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={cluster === c}
          onClick={() => choose(c)}
          className={`rounded-full px-2.5 py-1 font-medium transition ${
            cluster === c
              ? c === 'devnet'
                ? 'bg-[#b45309] text-white'
                : 'bg-[#0D0D0C] text-[#FBF6EF]'
              : 'text-[#0D0D0C]/60 hover:text-[#0D0D0C]'
          }`}
        >
          {NETWORKS[c].label}
        </button>
      ))}
    </div>
  );
}
