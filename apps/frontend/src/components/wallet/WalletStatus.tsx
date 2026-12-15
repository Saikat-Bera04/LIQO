'use client';

import { useWallet } from '@/hooks/useWallet';
import { formatAddress } from '@/lib/format';
import { NETWORKS } from '@/lib/networks';
import { useNetworkStore } from '@/stores/network.store';

export function WalletStatus() {
  const { connected, publicKey, walletName, solBalance, walletError } = useWallet();
  const cluster = useNetworkStore((s) => s.cluster);

  return (
    <div className="liqo-box p-3.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-medium text-[#0D0D0C]/70">{walletName ?? 'Wallet'}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            connected
              ? 'bg-[#15803d]/15 text-[#15803d]'
              : 'bg-[#0D0D0C]/10 text-[#0D0D0C]/60'
          }`}
        >
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      {connected && publicKey ? (
        <div className="mt-2 space-y-1 font-mono text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#0D0D0C]/50">Address</span>
            <span className="text-[#0D0D0C]">{formatAddress(publicKey, 6)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#0D0D0C]/50">SOL ({NETWORKS[cluster].label})</span>
            <span className="text-[#0D0D0C] tabular-nums">
              {solBalance !== null ? `${solBalance.toFixed(4)} SOL` : 'Unavailable'}
            </span>
          </div>
        </div>
      ) : null}
      {walletError ? (
        <p className="mt-2 text-[11px] text-[#b91c1c]">{walletError}</p>
      ) : null}
    </div>
  );
}
