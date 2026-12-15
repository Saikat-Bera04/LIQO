import type { Cluster } from './networks';

/**
 * Trades submitted from this browser. The backend keeps no trade history, so
 * this is a local index of signatures; every entry is re-verified on-chain via
 * POST /api/trade/receipt before its outcome is shown.
 */
export interface LocalTradeRecord {
  signature: string;
  owner: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  quotedOutAmount: string;
  minOutAmount: string;
  requestId: string;
  submittedAt: string;
  /** Absent on records saved before devnet support: those were mainnet. */
  cluster?: Cluster;
}

const KEY = 'depthguard.trades.v1';

export function loadTrades(): LocalTradeRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as LocalTradeRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveTrade(record: LocalTradeRecord): void {
  const trades = [record, ...loadTrades().filter((t) => t.signature !== record.signature)].slice(0, 100);
  window.localStorage.setItem(KEY, JSON.stringify(trades));
}
