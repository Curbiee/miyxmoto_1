'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShoppingBag, X, Search } from 'lucide-react';
import { useCart } from '@/context/CartContext';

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
    <header className="brand-header sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
      {announcementText && (
        <div className="announcement-bar px-4 py-1.5 text-center text-xs font-medium text-white">
          <span className="relative z-10">{announcementText}</span>
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt={storeName}
            className="h-10 w-10 rounded-full border-2 border-[#800020] object-cover shadow-sm transition-transform duration-300 hover:scale-105"
          />
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#101010] sm:text-lg">
              {storeName}
            </span>
            <span className="block text-[11px] font-medium text-[#800020]">
              Digital Essentials
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link py-1 text-sm font-semibold transition-colors ${
                  active
                    ? 'nav-link-active text-[#800020]'
                    : 'text-neutral-700 hover:text-[#800020]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/products"
            aria-label="Search products"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100 hover:text-[#800020] sm:flex"
          >
            <Search className="h-5 w-5" />
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex h-10 items-center gap-2 rounded-full bg-[#101010] px-3.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(128,0,32,0.2)] transition-all hover:bg-[#800020] hover:shadow-[0_8px_22px_rgba(128,0,32,0.35)] sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {totalCount > 0 && (
              <span className="animate-badge-pop inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D94A65] px-1.5 text-[11px] font-bold text-white">
                {totalCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-slide-down border-t border-neutral-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? 'bg-[#800020]/10 text-[#800020]'
                      : 'text-neutral-800 hover:bg-neutral-100'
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
