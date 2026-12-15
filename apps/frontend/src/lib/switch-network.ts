import { NETWORKS, type Cluster } from './networks';
import { useNetworkStore } from '@/stores/network.store';
import { useExecutionStore, useQuoteStore, useTradeFormStore } from '@/stores/trade.store';

/** Switches cluster and resets everything tied to the old one: pair, mode, quote, execution. */
export function switchNetwork(next: Cluster): void {
  useNetworkStore.getState().setCluster(next);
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
}
