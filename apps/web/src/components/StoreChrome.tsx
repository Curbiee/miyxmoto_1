'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Grid2X2,
  Home,
  Package,
  PackageSearch,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';

const TABS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/products', label: 'Shop', icon: Grid2X2 },
  { href: '/categories', label: 'Categories', icon: Package },
  { href: '/cart', label: 'Cart', icon: ShoppingBag },
  { href: '/orders', label: 'Orders', icon: PackageSearch },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const { totalCount } = useCart();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#800020]/15 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(16,16,16,0.06)] backdrop-blur dark:border-[#800020]/30 dark:bg-[#160d10]/95 md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((tab) => {
          const active =
            tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-bold transition ${
                active ? 'tab-active text-[#800020] dark:text-[#F1A7B6]' : 'text-neutral-500 hover:text-[#800020] dark:text-neutral-400 dark:hover:text-[#F1A7B6]'
              }`}
            >
              <span className="tab-indicator" />
              <Icon className={`h-5 w-5 transition-transform duration-200 ${active ? 'scale-110' : ''}`} />
              <span>{tab.label}</span>
              {tab.href === '/cart' && totalCount > 0 && (
                <span className="animate-badge-pop absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D94A65] px-1 text-[9px] font-bold text-white shadow-sm">
                  {totalCount}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobilePageHeader({ title }: { title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2 md:hidden">
      <Link
        href="/"
        aria-label="Go back"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#800020]/15 bg-white text-[#800020] shadow-sm transition hover:bg-[#800020]/5 dark:border-[#D94A65]/30 dark:bg-[#24161b] dark:text-[#F1A7B6] dark:hover:bg-[#D94A65]/10"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="truncate text-lg font-extrabold text-[#101010] dark:text-[#f7f2f3]">{title}</h1>
    </div>
  );
}
