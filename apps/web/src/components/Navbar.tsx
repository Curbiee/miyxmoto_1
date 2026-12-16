'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { ThemeToggle } from '@/components/ThemeToggle';

interface NavbarProps {
  storeName?: string;
  announcementText?: string | null;
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/categories', label: 'Categories' },
  { href: '/orders', label: 'My Orders' },
  { href: '/contact', label: 'Contact Us' },
];

export function Navbar({
  storeName = 'MiyxMoto Shop',
  announcementText,
}: NavbarProps) {
  const pathname = usePathname();
  const { totalCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur dark:border-[#3a242b] dark:bg-[#160d10]/95">
      {announcementText && (
        <div className="border-b border-[#6b001b] bg-[#800020] px-4 py-2 text-center text-xs font-medium tracking-wide text-white">
          {announcementText}
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt={storeName}
            className="h-10 w-10 rounded-full border border-neutral-200 object-cover dark:border-[#4a2f36]"
          />
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-lg">
              {storeName}
            </span>
            <span className="block text-[11px] font-medium tracking-wide text-neutral-500 dark:text-neutral-400">
              Game credits & digital goods
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`border-b-2 py-1 text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#800020] text-[#800020] dark:border-[#f1a7b6] dark:text-[#f1a7b6]'
                    : 'border-transparent text-neutral-600 hover:text-[#101010] dark:text-neutral-300 dark:hover:text-[#f7f2f3]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link
            href="/products"
            aria-label="Search products"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 hover:text-[#800020] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-[#f1a7b6] sm:inline-flex"
          >
            <Search className="h-5 w-5" />
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex h-10 items-center gap-2 rounded-full border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-[#101010] transition hover:border-[#800020] hover:text-[#800020] dark:border-[#4a2f36] dark:bg-[#1b1115] dark:text-[#f7f2f3] dark:hover:border-[#d94a65] dark:hover:text-[#f1a7b6]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {totalCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#800020] px-1.5 text-[11px] font-bold text-white">
                {totalCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-slide-down border-t border-neutral-200 bg-white px-4 py-4 dark:border-[#3a242b] dark:bg-[#1b1115] md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? 'bg-[#800020]/8 text-[#800020] dark:bg-[#800020]/20 dark:text-[#f1a7b6]'
                      : 'text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
