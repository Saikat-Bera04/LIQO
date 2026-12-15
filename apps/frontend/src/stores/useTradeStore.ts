'use client';

import { create } from 'zustand';

interface TradeUiState {
  selectedPair: string;
  tradeSizeUsd: number;
  slippageBps: number;
  setSelectedPair: (pair: string) => void;
  setTradeSizeUsd: (size: number) => void;
  setSlippageBps: (bps: number) => void;
}

export const useTradeStore = create<TradeUiState>((set) => ({
  selectedPair: 'SOL/USDC',
  tradeSizeUsd: 25_000,
  slippageBps: 50,
  setSelectedPair: (selectedPair) => set({ selectedPair }),
  setTradeSizeUsd: (tradeSizeUsd) => set({ tradeSizeUsd }),
  setSlippageBps: (slippageBps) => set({ slippageBps }),
}));
