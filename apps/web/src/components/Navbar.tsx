'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { formatPhpFromCentavos } from '@miyxmoto/shared';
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
  const { totalCount, totalCentavos } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="animate-fade-in sticky top-0 z-40 border-b-2 border-[#800020] bg-white/95 backdrop-blur dark:border-[#d94a65] dark:bg-[#160d10]/95">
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
              <span className="block font-serif text-lg font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-xl">
                {storeName}
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#800020] dark:text-[#f1a7b6]">
                Game credits &amp; digital goods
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
              className="relative inline-flex h-10 items-center gap-2 bg-[#800020] px-4 text-sm font-semibold text-white transition hover:bg-[#4A0018] dark:bg-[#d94a65] dark:text-[#1b1115] dark:hover:bg-[#f1a7b6]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {totalCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f7f2f3] px-1.5 text-[11px] font-bold text-[#800020] dark:bg-[#1b1115] dark:text-[#f1a7b6]">
                  {totalCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10 md:hidden"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="drawer-backdrop absolute inset-0 h-full w-full bg-[#12090c]/70 backdrop-blur-sm"
          />
          <div className="drawer-panel absolute right-0 top-0 flex h-full w-[min(88vw,22rem)] flex-col border-l-2 border-[#d94a65] bg-[#fbf7f6] shadow-2xl dark:border-[#f1a7b6] dark:bg-[#160d10]">
            <div className="maroon-ink flex items-center justify-between gap-4 px-5 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">
                  MiyxMoto Shop
                </p>
                <p className="mt-1 font-serif text-xl font-semibold text-white">Browse the shop</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center border border-white/30 text-white transition hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#800020] dark:text-[#f1a7b6]">
                Navigate
              </p>
              <div className="mt-3 divide-y divide-neutral-200 dark:divide-[#3a242b]">
                {NAV_LINKS.map((link, index) => {
                  const active =
                    link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-14 items-center gap-3 py-3 text-[#2a000d] dark:text-[#f7f2f3]"
                    >
                      <span className="font-mono text-[11px] text-[#800020] dark:text-[#f1a7b6]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="flex-1 text-base font-semibold">{link.label}</span>
                      <ChevronRight className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" />
                      {active && <span aria-hidden="true" className="h-2 w-2 bg-[#800020] dark:bg-[#d94a65]" />}
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="border-t border-neutral-200 p-5 dark:border-[#3a242b]">
              <Link
                href="/cart"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between gap-4 border border-[#800020] bg-[#800020] px-4 py-4 text-white transition hover:bg-[#4A0018] dark:border-[#d94a65] dark:bg-[#d94a65] dark:text-[#1b1115] dark:hover:bg-[#f1a7b6]"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <ShoppingBag className="h-4 w-4" />
                  Your cart ({totalCount})
                </span>
                <span className="text-sm font-bold">{formatPhpFromCentavos(totalCentavos)}</span>
              </Link>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-[#6b4b54] dark:text-[#bdaeb2]">
                Guest checkout · GCash and QR Ph
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
