'use client';

import { useCallback } from 'react';
import { decimalToBaseUnits } from '@/lib/format';
import { riskService } from '@/services/risk.service';
import { tradeService } from '@/services/trade.service';
import { useQuoteStore, useTradeFormStore } from '@/stores/trade.store';
import type { TokenInfo } from '@/types/market';

/** Fetches an executable Jupiter quote and, in parallel, the risk analysis for the same trade. */
export function useTradeQuote(tokens: TokenInfo[]) {
  const { inputMint, outputMint, amountInput, slippageBps } = useTradeFormStore();
  const { quote, quoteError, isFetchingQuote, setQuote, setQuoteError, setIsFetchingQuote, setRisk } =
    useQuoteStore();

  const fetchQuote = useCallback(async () => {
    const inputToken = tokens.find((t) => t.mint === inputMint);
    if (!inputToken) {
      setQuoteError('Unknown input token.');
      return null;
    }
    if (inputMint === outputMint) {
      setQuoteError('Pay and receive tokens must differ.');
      setQuote(null);
      return null;
    }
    const amount = decimalToBaseUnits(amountInput, inputToken.decimals);
    if (!amount) {
      setQuoteError('Enter a valid positive token amount.');
      setQuote(null);
      return null;
    }

    const request = { inputMint, outputMint, amount, slippageBps };
    setIsFetchingQuote(true);
    setQuoteError(null);
    setRisk(null);
    const [quoteRes, riskRes] = await Promise.allSettled([
      tradeService.quote(request),
      riskService.analyze(request),
    ]);
    setIsFetchingQuote(false);

    setRisk(
      riskRes.status === 'fulfilled' ? riskRes.value : null,
      riskRes.status === 'rejected' ? String((riskRes.reason as Error)?.message ?? riskRes.reason) : null
    );
    if (quoteRes.status === 'rejected') {
      setQuote(null);
      setQuoteError((quoteRes.reason as Error)?.message ?? 'Unable to fetch executable quote.');
      return null;
    }
    setQuote(quoteRes.value.quote);
    return quoteRes.value.quote;
  }, [amountInput, inputMint, outputMint, setIsFetchingQuote, setQuote, setQuoteError, setRisk, slippageBps, tokens]);

  return { quote, quoteError, isFetchingQuote, fetchQuote };
}
