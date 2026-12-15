'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Clock,
  LayoutDashboard,
} from 'lucide-react';
import { cn } from '@/lib/format';

export const NAV_ITEMS = [
  { href: '/terminal', label: 'Overview', icon: LayoutDashboard },
  { href: '/markets', label: 'Markets', icon: BarChart3 },
  { href: '/analytics', label: 'Analytics', icon: Activity },
  { href: '/execute', label: 'Execute', icon: ArrowLeftRight },
  { href: '/history', label: 'History', icon: Clock },
  { href: '/docs', label: 'Docs', icon: BookOpen },
] as const;

interface NavigationProps {
  compact?: boolean;
  onNavigate?: () => void;
}

export function Navigation({ compact = false, onNavigate }: NavigationProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="space-y-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium transition-all',
              active
                ? 'bg-[#0D0D0C] text-[#FBF6EF] shadow-sm'
                : 'border border-transparent text-[#0D0D0C]/70 hover:border-[#0D0D0C]/15 hover:bg-white/80 hover:text-[#0D0D0C]',
              compact && 'px-3 py-1.5'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
