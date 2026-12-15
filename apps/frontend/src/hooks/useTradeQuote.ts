'use client';

import { useCallback } from 'react';
import { decimalToBaseUnits } from '@/lib/format';
import { tradeService } from '@/services/trade.service';
import { useQuoteStore, useTradeFormStore } from '@/stores/trade.store';
import type { TokenInfo } from '@/types/market';

export function useTradeQuote(tokens: TokenInfo[]) {
  const { inputMint, outputMint, amountInput, slippageBps } = useTradeFormStore();
  const { quote, quoteError, isFetchingQuote, setQuote, setQuoteError, setIsFetchingQuote } =
    useQuoteStore();

  const fetchQuote = useCallback(async () => {
    const inputToken = tokens.find((t) => t.mint === inputMint);
    const decimals = inputToken?.decimals ?? 9;
    const baseAmount = decimalToBaseUnits(amountInput, decimals);

    if (!baseAmount) {
      setQuoteError('Enter a valid positive token amount.');
      setQuote(null);
      return null;
    }

    setIsFetchingQuote(true);
    setQuoteError(null);
    try {
      const res = await tradeService.createQuote({
        inputMint,
        outputMint,
        amount: baseAmount,
        slippageBps,
      });
      setQuote(res.quote);
      return res.quote;
    } catch (err) {
      setQuote(null);
      setQuoteError(
        err instanceof Error ? err.message : 'Unable to fetch executable quote.'
      );
      return null;
    } finally {
      setIsFetchingQuote(false);
    }
  }, [
    amountInput,
    inputMint,
    outputMint,
    setIsFetchingQuote,
    setQuote,
    setQuoteError,
    slippageBps,
    tokens,
  ]);

  return { quote, quoteError, isFetchingQuote, fetchQuote };
}
