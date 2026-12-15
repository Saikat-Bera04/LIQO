import type { MarketSummary, TokenInfo } from '@/types/market';
import { formatAddress } from '@/lib/format';

interface TokenHeaderProps {
  token: TokenInfo | null;
  market: MarketSummary | null;
}

export function TokenHeader({ token, market }: TokenHeaderProps) {
  if (!token) return null;

  return (
    <div className="liqo-box flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-[#0D0D0C]">
            {market?.pair ?? `${token.symbol}/USDC`}
          </h1>
          <span className="rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-2.5 py-0.5 font-mono text-[11px] text-[#0D0D0C]/70">
            {token.decimals} decimals
          </span>
        </div>
        <p className="mt-0.5 font-mono text-xs text-[#0D0D0C]/50">
          Mint: {formatAddress(token.mint, 8)}
        </p>
      </div>

      {market ? (
        <span className="rounded-full border border-[#0D0D0C]/20 bg-[#0D0D0C] px-3 py-1 text-xs font-medium text-[#FBF6EF]">
          Risk: {market.riskLevel} ({market.riskScore}/100)
        </span>
      ) : (
        <span className="rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 text-xs text-[#0D0D0C]/65">
          Risk: Pending Live Feed
        </span>
      )}
    </div>
  );
}
