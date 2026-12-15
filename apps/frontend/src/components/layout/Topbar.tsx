'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { NetworkSwitch } from '@/components/wallet/NetworkSwitch';
import { WalletConnect } from '@/components/wallet/WalletConnect';
import { Navigation } from './Navigation';

interface TopbarProps {
  onOpenSidebar: () => void;
}

export function Topbar({ onOpenSidebar }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#0D0D0C]/10 bg-[#FBF6EF]/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-full border border-[#0D0D0C]/15 bg-white p-1.5 text-[#0D0D0C]/70 hover:text-[#0D0D0C] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <Link
          href="/"
          className="text-xs font-medium tracking-wide text-[#0D0D0C]/60 hover:text-[#0D0D0C]"
        >
          LIQO · SOLANA LIQUIDITY &amp; EXECUTION INTELLIGENCE
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:flex lg:hidden">
          <Navigation compact />
        </div>
        <NetworkSwitch />
        <WalletConnect />
      </div>
    </header>
  );
}
