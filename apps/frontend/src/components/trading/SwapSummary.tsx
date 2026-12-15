'use client';

import type { GuardedQuoteResponse } from '@/types/trade';
import type { TokenInfo } from '@/types/market';
import { baseUnitsToDecimal, formatAddress } from '@/lib/format';

interface SwapSummaryProps {
  quote: GuardedQuoteResponse | null;
  tokens: TokenInfo[];
  walletAddress: string | null;
  protectionMode: 'standard_min_out' | 'anchor_guard';
  confirmed: boolean;
  onToggleConfirm: (checked: boolean) => void;
}

export function SwapSummary({
  quote,
  tokens,
  walletAddress,
  protectionMode,
  confirmed,
  onToggleConfirm,
}: SwapSummaryProps) {
  if (!quote) return null;

  const inToken = tokens.find((t) => t.mint === quote.inputMint);
  const outToken = tokens.find((t) => t.mint === quote.outputMint);

  return (
    <div className="liqo-box space-y-3 p-4 text-xs">
      <h3 className="font-semibold uppercase tracking-wider text-[#0D0D0C]">
        Pre-Signature Transaction Summary
      </h3>
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex justify-between">
          <span className="text-[#0D0D0C]/60">Signer (Phantom)</span>
          <span className="text-[#0D0D0C]">
            {walletAddress ? formatAddress(walletAddress, 6) : 'Not connected'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0D0D0C]/60">Protection</span>
          <span className="text-[#0D0D0C]">
            {protectionMode === 'anchor_guard'
              ? 'Anchor Execution Guard (Unavailable)'
              : 'Standard Jupiter Minimum-Output'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0D0D0C]/60">Pay</span>
          <span className="text-[#0D0D0C]">
            {baseUnitsToDecimal(quote.inAmount, inToken?.decimals ?? 9)} {inToken?.symbol}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0D0D0C]/60">Min Receive</span>
          <span className="font-semibold text-[#15803d]">
            {baseUnitsToDecimal(quote.otherAmountThreshold, outToken?.decimals ?? 6)}{' '}
            {outToken?.symbol}
          </span>
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2 border-t border-[#0D0D0C]/10 pt-3 text-[#0D0D0C]/80">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => onToggleConfirm(e.target.checked)}
          className="mt-0.5 rounded border-[#0D0D0C]/30"
        />
        <span>
          I have reviewed the expected output, minimum output, and risk warnings, and authorize requesting a signature from Phantom.
        </span>
      </label>
    </div>
  );
}
