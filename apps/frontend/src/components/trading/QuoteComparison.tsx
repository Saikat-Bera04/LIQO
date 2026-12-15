import type { QuoteSummary } from '@/types/trade';
import type { TokenInfo } from '@/types/market';
import { baseUnitsToDecimal } from '@/lib/format';
import { provenanceOf } from '@/lib/provenance';
import { DataFreshness } from '@/components/common/DataFreshness';

interface QuoteComparisonProps {
  quote: QuoteSummary | null;
  tokens: TokenInfo[];
}

export function QuoteComparison({ quote, tokens }: QuoteComparisonProps) {
  if (!quote) {
    return (
      <div className="liqo-box p-4 text-xs text-[#0D0D0C]/65">
        Fetch an executable Jupiter quote from the backend to compare expected output against market reference prices.
      </div>
    );
  }

  const inToken = tokens.find((t) => t.mint === quote.inputMint);
  const outToken = tokens.find((t) => t.mint === quote.outputMint);
  const inDec = inToken?.decimals ?? 9;
  const outDec = outToken?.decimals ?? 6;

  return (
    <div className="liqo-box liqo-box-sage space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Executable Quote Comparison
        </h2>
        <DataFreshness provenance={provenanceOf('jupiter-swap-v2', quote.fetchedAt, false)} />
      </div>

      <dl className="divide-y divide-[#0D0D0C]/10 text-xs">
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Input Amount</dt>
          <dd className="font-mono font-medium text-[#0D0D0C] tabular-nums">
            {baseUnitsToDecimal(quote.inAmount, inDec)} {inToken?.symbol ?? ''}
          </dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Expected Output</dt>
          <dd className="font-mono font-medium text-[#0D0D0C] tabular-nums">
            {baseUnitsToDecimal(quote.outAmount, outDec)} {outToken?.symbol ?? ''}
          </dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Minimum Output (Protected)</dt>
          <dd className="font-mono font-semibold text-[#15803d] tabular-nums">
            {baseUnitsToDecimal(quote.minOutAmount, outDec)} {outToken?.symbol ?? ''}
          </dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Route</dt>
          <dd className="font-mono text-[#0D0D0C] tabular-nums">
            {quote.route.map((h) => h.label).join(' → ') || '—'}
            {quote.router ? ` (${quote.router})` : ''}
          </dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Estimated Price Impact</dt>
          <dd className="font-mono text-[#0D0D0C] tabular-nums">
            {quote.priceImpactPct === null ? 'unavailable' : `${quote.priceImpactPct.toFixed(4)}%`}
          </dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-[#0D0D0C]/60">Quote Expires</dt>
          <dd className="font-mono text-[#0D0D0C]/60 tabular-nums">
            {new Date(quote.expiresAt).toLocaleTimeString()}
          </dd>
        </div>
      </dl>
    </div>
  );
}
