'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { WalletProvider } from '@/components/wallet/WalletProvider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  if (pathname === '/') {
    return <WalletProvider>{children}</WalletProvider>;
  }

  return (
    <WalletProvider>
      <div className="relative flex min-h-screen bg-[#FBF6EF] text-[#0D0D0C]">
        {/* Subtle ambient pastel gradient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-50"
          style={{
            background:
              'radial-gradient(45% 45% at 88% 12%, rgba(246, 222, 104, 0.25), transparent 70%), radial-gradient(40% 40% at 15% 85%, rgba(249, 150, 84, 0.18), transparent 70%), radial-gradient(40% 40% at 75% 85%, rgba(222, 150, 200, 0.16), transparent 70%)',
          }}
        />
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
          <main className="flex-1 p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </WalletProvider>
  );
}
