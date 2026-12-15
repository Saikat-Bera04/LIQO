'use client';

import { useCallback } from 'react';
import { decimalToBaseUnits } from '@/lib/format';
import { riskService } from '@/services/risk.service';
import { tradeService } from '@/services/trade.service';
import { useNetworkStore } from '@/stores/network.store';
import { useQuoteStore, useTradeFormStore } from '@/stores/trade.store';
import type { TokenInfo } from '@/types/market';

/**
 * Fetches an executable quote (Jupiter on mainnet, Orca devnet pool on devnet)
 * and, on mainnet, the risk analysis for the same trade in parallel.
 */
export function useTradeQuote(tokens: TokenInfo[]) {
  const { inputMint, outputMint, amountInput, slippageBps } = useTradeFormStore();
  const cluster = useNetworkStore((s) => s.cluster);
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
      tradeService.quote({ ...request, cluster }),
      cluster === 'mainnet'
        ? riskService.analyze(request)
        : Promise.reject(new Error('risk scoring uses mainnet market data and is not computed for devnet test tokens.')),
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
  }, [amountInput, cluster, inputMint, outputMint, setIsFetchingQuote, setQuote, setQuoteError, setRisk, slippageBps, tokens]);

  return { quote, quoteError, isFetchingQuote, fetchQuote };
}
