'use client';

import { useEffect, useMemo } from 'react';
import {
  ConnectionProvider,
  WalletProvider as AdapterWalletProvider,
  useConnection,
  useWallet as useAdapterWallet,
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import { NETWORKS } from '@/lib/networks';
import { fetchSolBalance } from '@/lib/solana';
import { useNetworkStore } from '@/stores/network.store';
import { useWalletStore } from '@/stores/wallet.store';

/**
 * Solana wallet adapter. Wallets are discovered through the Wallet Standard
 * (Phantom, Solflare, Backpack, …), so no wallet-specific adapters are listed.
 * The wallet only signs; the app never holds keys.
 */
export function WalletProvider({ children }: { children: React.ReactNode }) {
  const cluster = useNetworkStore((s) => s.cluster);
  useEffect(() => {
    void useNetworkStore.persist.rehydrate();
  }, []);
  const endpoint = NETWORKS[cluster].rpcUrl;
  const wallets = useMemo(() => [], []);
  const setWalletError = useWalletStore((s) => s.setWalletError);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <AdapterWalletProvider wallets={wallets} autoConnect onError={(e) => setWalletError(e.message || e.name)}>
        <WalletModalProvider>
          <BalanceSync />
          {children}
        </WalletModalProvider>
      </AdapterWalletProvider>
    </ConnectionProvider>
  );
}

/** Keeps the SOL balance of the connected wallet on the selected cluster in the wallet store. */
function BalanceSync() {
  const { connection } = useConnection();
  const { publicKey } = useAdapterWallet();
  const { setSolBalance } = useWalletStore();
  const address = publicKey?.toBase58() ?? null;

  useEffect(() => {
    setSolBalance(null);
    if (!address) return;
    let cancelled = false;
    const load = () =>
      fetchSolBalance(connection, address).then(
        (sol) => !cancelled && setSolBalance(sol),
        () => !cancelled && setSolBalance(null)
      );
    void load();
    const id = setInterval(load, 20_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [address, connection, setSolBalance]);

  return null;
}
