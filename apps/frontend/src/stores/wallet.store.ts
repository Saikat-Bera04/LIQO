'use client';

import { create } from 'zustand';

/** Balance of the connected wallet; connection state itself lives in the wallet adapter. */
interface WalletState {
  solBalance: number | null;
  walletError: string | null;
  setSolBalance: (balance: number | null) => void;
  setWalletError: (error: string | null) => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  solBalance: null,
  walletError: null,
  setSolBalance: (solBalance) => set({ solBalance }),
  setWalletError: (walletError) => set({ walletError }),
}));
