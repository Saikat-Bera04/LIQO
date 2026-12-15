'use client';

import { useCallback } from 'react';
import { fetchSolBalance, fetchSplTokenBalance, getPhantomProvider } from '@/lib/solana';
import { useWalletStore } from '@/stores/wallet.store';

export function useWallet() {
  const {
    connected,
    connecting,
    publicKey,
    solBalance,
    tokenBalances,
    walletError,
    phantomAvailable,
    setConnected,
    setConnecting,
    setSolBalance,
    setTokenBalance,
    setWalletError,
    disconnectState,
  } = useWalletStore();

  const refreshBalances = useCallback(
    async (address: string, mints: string[] = []) => {
      try {
        const sol = await fetchSolBalance(address);
        setSolBalance(sol);
      } catch {
        setSolBalance(null);
      }
      for (const mint of mints) {
        try {
          const bal = await fetchSplTokenBalance(address, mint);
          setTokenBalance(mint, bal);
        } catch {
          // Non-fatal if RPC rate-limits individual token lookup
        }
      }
    },
    [setSolBalance, setTokenBalance]
  );

  const connect = useCallback(async () => {
    const provider = getPhantomProvider();
    if (!provider) {
      setWalletError('Phantom wallet extension not detected in this browser.');
      return;
    }

    setConnecting(true);
    setWalletError(null);
    try {
      const resp = await provider.connect();
      const address = resp.publicKey.toBase58();
      setConnected(true, address);
      await refreshBalances(address);
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : 'Wallet connection rejected.'
      );
    } finally {
      setConnecting(false);
    }
  }, [refreshBalances, setConnected, setConnecting, setWalletError]);

  const disconnect = useCallback(async () => {
    const provider = getPhantomProvider();
    try {
      await provider?.disconnect();
    } catch {
      // Clear local state regardless
    }
    disconnectState();
  }, [disconnectState]);

  return {
    connected,
    connecting,
    publicKey,
    solBalance,
    tokenBalances,
    walletError,
    phantomAvailable,
    connect,
    disconnect,
    refreshBalances,
  };
}
