'use client';

import { create } from 'zustand';
import { DEFAULT_BASE_MINT, DEFAULT_QUOTE_MINT } from '@/lib/constants';

interface MarketState {
  selectedBaseMint: string;
  selectedQuoteMint: string;
  searchQuery: string;
  setSelectedBaseMint: (mint: string) => void;
  setSelectedQuoteMint: (mint: string) => void;
  setSearchQuery: (query: string) => void;
}

export const useMarketStore = create<MarketState>((set) => ({
  selectedBaseMint: DEFAULT_BASE_MINT,
  selectedQuoteMint: DEFAULT_QUOTE_MINT,
  searchQuery: '',
  setSelectedBaseMint: (selectedBaseMint) => set({ selectedBaseMint }),
  setSelectedQuoteMint: (selectedQuoteMint) => set({ selectedQuoteMint }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
