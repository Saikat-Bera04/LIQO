'use client';

import { useCallback } from 'react';
import { useWallet as useAdapterWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useWalletStore } from '@/stores/wallet.store';

/** The connected wallet (any Wallet Standard wallet) and its SOL balance on the selected cluster. */
export function useWallet() {
  const adapter = useAdapterWallet();
  const { setVisible } = useWalletModal();
  const { solBalance, walletError, setWalletError } = useWalletStore();

  const connect = useCallback(() => {
    setWalletError(null);
    setVisible(true);
  }, [setVisible, setWalletError]);
  const disconnect = useCallback(async () => {
    try {
      await adapter.disconnect();
    } catch {
      // The adapter clears its state regardless.
    }
  }, [adapter]);

  return {
    connected: adapter.connected,
    connecting: adapter.connecting,
    publicKey: adapter.publicKey?.toBase58() ?? null,
    walletName: adapter.wallet?.adapter.name ?? null,
    walletIcon: adapter.wallet?.adapter.icon ?? null,
    signTransaction: adapter.signTransaction,
    solBalance,
    walletError,
    connect,
    disconnect,
  };
}
