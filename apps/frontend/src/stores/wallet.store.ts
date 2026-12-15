'use client';

import { create } from 'zustand';

interface WalletState {
  connected: boolean;
  connecting: boolean;
  publicKey: string | null;
  solBalance: number | null;
  tokenBalances: Record<string, string>;
  walletError: string | null;
  phantomAvailable: boolean;
  setConnected: (connected: boolean, publicKey: string | null) => void;
  setConnecting: (connecting: boolean) => void;
  setSolBalance: (balance: number | null) => void;
  setTokenBalance: (mint: string, baseUnits: string) => void;
  setWalletError: (error: string | null) => void;
  setPhantomAvailable: (available: boolean) => void;
  disconnectState: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  connected: false,
  connecting: false,
  publicKey: null,
  solBalance: null,
  tokenBalances: {},
  walletError: null,
  phantomAvailable: false,
  setConnected: (connected, publicKey) => set({ connected, publicKey, walletError: null }),
  setConnecting: (connecting) => set({ connecting }),
  setSolBalance: (solBalance) => set({ solBalance }),
  setTokenBalance: (mint, baseUnits) =>
    set((state) => ({
      tokenBalances: { ...state.tokenBalances, [mint]: baseUnits },
    })),
  setWalletError: (walletError) => set({ walletError }),
  setPhantomAvailable: (phantomAvailable) => set({ phantomAvailable }),
  disconnectState: () =>
    set({
      connected: false,
      connecting: false,
      publicKey: null,
      solBalance: null,
      tokenBalances: {},
      walletError: null,
    }),
}));
