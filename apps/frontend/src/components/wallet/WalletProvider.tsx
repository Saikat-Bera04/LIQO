'use client';

import { useEffect } from 'react';
import { getPhantomProvider } from '@/lib/solana';
import { useWalletStore } from '@/stores/wallet.store';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { setPhantomAvailable, setConnected, disconnectState } = useWalletStore();

  useEffect(() => {
    const provider = getPhantomProvider();
    setPhantomAvailable(Boolean(provider));

    if (!provider) return;

    if (provider.isConnected && provider.publicKey) {
      setConnected(true, provider.publicKey.toBase58());
    }

    const handleAccountChanged = (newPublicKey: unknown) => {
      const pk = newPublicKey as { toBase58?: () => string } | null;
      if (pk && typeof pk.toBase58 === 'function') {
        setConnected(true, pk.toBase58());
      } else {
        disconnectState();
      }
    };

    const handleDisconnect = () => {
      disconnectState();
    };

    provider.on?.('accountChanged', handleAccountChanged);
    provider.on?.('disconnect', handleDisconnect);

    return () => {
      provider.removeListener?.('accountChanged', handleAccountChanged);
      provider.removeListener?.('disconnect', handleDisconnect);
    };
  }, [disconnectState, setConnected, setPhantomAvailable]);

  return <>{children}</>;
}
