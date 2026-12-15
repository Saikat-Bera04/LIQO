'use client';

import { create } from 'zustand';
import { DEFAULT_BASE_MINT, DEFAULT_QUOTE_MINT } from '@/lib/constants';
import type { RiskAnalysisResponse } from '@/types/risk';
import type { ExecutionPhase, QuoteSummary, Receipt } from '@/types/trade';

interface TradeFormState {
  inputMint: string;
  outputMint: string;
  amountInput: string;
  slippageBps: number;
  protectionMode: 'standard_min_out' | 'anchor_guard';
  setInputMint: (mint: string) => void;
  setOutputMint: (mint: string) => void;
  setAmountInput: (amount: string) => void;
  setSlippageBps: (bps: number) => void;
  setProtectionMode: (mode: 'standard_min_out' | 'anchor_guard') => void;
  swapTokens: () => void;
}

export const useTradeFormStore = create<TradeFormState>((set) => ({
  inputMint: DEFAULT_BASE_MINT,
  outputMint: DEFAULT_QUOTE_MINT,
  amountInput: '1',
  slippageBps: 50,
  protectionMode: 'standard_min_out',
  setInputMint: (inputMint) => set({ inputMint }),
  setOutputMint: (outputMint) => set({ outputMint }),
  setAmountInput: (amountInput) => set({ amountInput }),
  setSlippageBps: (slippageBps) => set({ slippageBps }),
  setProtectionMode: (protectionMode) => set({ protectionMode }),
  swapTokens: () =>
    set((state) => ({
      inputMint: state.outputMint,
      outputMint: state.inputMint,
    })),
}));

interface QuoteState {
  quote: QuoteSummary | null;
  quoteError: string | null;
  isFetchingQuote: boolean;
  /** Risk analysis for the same trade; independent of the quote succeeding. */
  risk: RiskAnalysisResponse | null;
  riskError: string | null;
  setQuote: (quote: QuoteSummary | null) => void;
  setQuoteError: (error: string | null) => void;
  setIsFetchingQuote: (loading: boolean) => void;
  setRisk: (risk: RiskAnalysisResponse | null, riskError?: string | null) => void;
}

export const useQuoteStore = create<QuoteState>((set) => ({
  quote: null,
  quoteError: null,
  isFetchingQuote: false,
  risk: null,
  riskError: null,
  setQuote: (quote) => set({ quote }),
  setQuoteError: (quoteError) => set({ quoteError }),
  setIsFetchingQuote: (isFetchingQuote) => set({ isFetchingQuote }),
  setRisk: (risk, riskError = null) => set({ risk, riskError }),
}));

interface ExecutionState {
  phase: ExecutionPhase;
  txSignature: string | null;
  receipt: Receipt | null;
  executionError: string | null;
  confirmedByUser: boolean;
  setPhase: (phase: ExecutionPhase) => void;
  setTxSignature: (sig: string | null) => void;
  setReceipt: (receipt: Receipt | null) => void;
  setExecutionError: (error: string | null) => void;
  setConfirmedByUser: (confirmed: boolean) => void;
  resetExecution: () => void;
}

export const useExecutionStore = create<ExecutionState>((set) => ({
  phase: 'idle',
  txSignature: null,
  receipt: null,
  executionError: null,
  confirmedByUser: false,
  setPhase: (phase) => set({ phase }),
  setTxSignature: (txSignature) => set({ txSignature }),
  setReceipt: (receipt) => set({ receipt }),
  setExecutionError: (executionError) => set({ executionError }),
  setConfirmedByUser: (confirmedByUser) => set({ confirmedByUser }),
  resetExecution: () =>
    set({
      phase: 'idle',
      txSignature: null,
      receipt: null,
      executionError: null,
      confirmedByUser: false,
    }),
}));
