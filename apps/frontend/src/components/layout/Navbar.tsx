import Link from 'next/link';
import { WalletButton } from '@/components/wallet/WalletButton';

const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/markets', label: 'Markets' },
  { href: '/execute', label: 'Execute' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/history', label: 'History' },
];

export function Navbar() {
  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-lg font-semibold tracking-tight text-sky-400">
            DepthGuard
          </Link>
          <nav className="flex items-center gap-5 text-sm text-slate-300">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <WalletButton />
      </div>
    </header>
  );
}
