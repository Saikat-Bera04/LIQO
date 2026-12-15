'use client';

import { Wallet, LogOut } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { formatAddress } from '@/lib/format';

export function WalletConnect() {
  const { connected, connecting, publicKey, walletName, walletIcon, connect, disconnect } = useWallet();

  if (connected && publicKey) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/15 bg-white px-3 py-1.5 font-mono text-xs text-[#0D0D0C]">
          {walletIcon ? <img src={walletIcon} alt="" className="h-3.5 w-3.5" /> : null}
          {formatAddress(publicKey, 4)}
        </span>
        <button
          type="button"
          onClick={disconnect}
          title={`Disconnect ${walletName ?? 'wallet'}`}
          aria-label={`Disconnect ${walletName ?? 'wallet'}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#0D0D0C]/15 bg-white px-3 py-1.5 text-xs text-[#0D0D0C]/70 transition hover:border-[#0D0D0C] hover:text-[#0D0D0C]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Disconnect</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={connect}
      disabled={connecting}
      className="inline-flex items-center gap-2 rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-1.5 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C] disabled:opacity-50"
    >
      <Wallet className="h-3.5 w-3.5" />
      <span>{connecting ? 'Connecting…' : 'Connect Wallet'}</span>
    </button>
  );
}
