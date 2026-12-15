'use client';

import Link from 'next/link';
import { X } from 'lucide-react';
import { LiqoLogoMark } from '@/components/landing/ChainLogos';
import { WalletStatus } from '@/components/wallet/WalletStatus';
import { Navigation } from './Navigation';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-[#0D0D0C]/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-[#0D0D0C]/10 bg-[#FBF6EF]/95 p-4 backdrop-blur-md transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <LiqoLogoMark className="h-7 w-7" />
              <div>
                <p className="text-sm font-semibold tracking-tight text-[#0D0D0C]">
                  liqo
                </p>
                <p className="text-[10px] uppercase tracking-wider text-[#0D0D0C]/50">
                  Execution Terminal
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-full p-1.5 text-[#0D0D0C]/60 hover:bg-white hover:text-[#0D0D0C] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Navigation onNavigate={onClose} />
        </div>

        <div className="space-y-3">
          <WalletStatus />
          <p className="px-1 text-[11px] leading-relaxed text-[#0D0D0C]/50">
            Non-custodial terminal. Market intelligence and risk scoring are served by the LIQO Fastify API.
          </p>
        </div>
      </aside>
    </>
  );
}
