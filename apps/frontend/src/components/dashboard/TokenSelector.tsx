'use client';

import type { TokenInfo } from '@/types/market';
import { useMarketStore } from '@/stores/market.store';

interface TokenSelectorProps {
  tokens: TokenInfo[];
}

export function TokenSelector({ tokens }: TokenSelectorProps) {
  const { selectedBaseMint, setSelectedBaseMint } = useMarketStore();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="token-selector" className="text-xs font-medium text-[#0D0D0C]/60">
        Asset
      </label>
      <select
        id="token-selector"
        value={selectedBaseMint}
        onChange={(e) => setSelectedBaseMint(e.target.value)}
        className="rounded-full border border-[#0D0D0C]/15 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
      >
        {tokens.map((token) => (
          <option key={token.mint} value={token.mint}>
            {token.symbol} — {token.name}
          </option>
        ))}
      </select>
    </div>
  );
}
