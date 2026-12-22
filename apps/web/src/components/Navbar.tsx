'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Grid,
  Home,
  Menu,
  MessageCircle,
  PackageSearch,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatPhpFromCentavos } from '@miyxmoto/shared';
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
  const router = useRouter();
  const { items, totalCount, totalCentavos, removeItem } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        {announcementText && (
          <div className="bg-gradient-to-r from-[#4A0018] via-[#800020] to-[#4A0018] px-4 py-1.5 text-center text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-pink-200" />
              {announcementText}
            </span>
          </div>
        )}

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={storeName}
              className="h-10 w-10 rounded-full border-2 border-[#800020] object-cover shadow-sm"
            />
            <div>
              <span className="font-display block text-base font-extrabold tracking-tight text-[#101010] sm:text-lg">
                {storeName}
              </span>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#800020]">
                Digital Essentials
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#800020]/10 text-[#800020]'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-[#101010]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <form
              onSubmit={handleQuickSearch}
              className="hidden items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 focus-within:border-[#800020] focus-within:bg-white md:flex"
            >
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search top-ups..."
                className="w-36 bg-transparent text-xs font-medium text-[#101010] outline-none placeholder:text-neutral-400 xl:w-44"
              />
            </form>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-[#101010] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#800020] sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {totalCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D94A65] px-1.5 text-[11px] font-extrabold text-white">
                  {totalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-xl p-2 text-neutral-700 hover:bg-neutral-100 lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Tablet/Mobile Expanded Drawer */}
        {mobileOpen && (
          <div className="border-t border-neutral-200 bg-white px-4 py-4 lg:hidden">
            <form
              onSubmit={handleQuickSearch}
              className="mb-3 flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2"
            >
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Mobile Legends, Genshin, Roblox..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </form>
            <nav className="grid gap-1.5 sm:grid-cols-2">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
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

      {/* Slide-over Quick Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setCartOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#800020]" />
                <h2 className="font-display text-lg font-extrabold text-[#101010]">
                  Your Cart ({totalCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-12 w-12 text-neutral-300" />
                  <p className="mt-3 text-sm font-bold text-[#101010]">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Add game top-ups or digital passes to get started.
                  </p>
                  <Link
                    href="/products"
                    onClick={() => setCartOpen(false)}
                    className="btn-primary mt-5 rounded-xl px-4 py-2.5 text-xs font-bold"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#101010]">
                          {item.productName}
                        </p>
                        <p className="text-xs font-semibold text-[#800020]">
                          {item.variationName} × {item.quantity}
                        </p>
                        <p className="mt-1 text-xs font-extrabold text-[#101010]">
                          {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-[#D94A65]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-neutral-200 bg-neutral-50 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-600">
                    Estimated Total
                  </span>
                  <span className="font-display text-xl font-extrabold text-[#800020]">
                    {formatPhpFromCentavos(totalCentavos)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="rounded-xl border border-neutral-300 bg-white py-3 text-center text-xs font-bold text-[#101010] hover:bg-neutral-100"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="btn-primary rounded-xl py-3 text-center text-xs font-bold"
                  >
                    Checkout →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-neutral-200 bg-white/95 py-1.5 backdrop-blur-md md:hidden">
        {[
          { href: '/', label: 'Home', icon: Home },
          { href: '/products', label: 'Shop', icon: Grid },
          { href: '/cart', label: 'Cart', icon: ShoppingBag, badge: totalCount },
          { href: '/orders', label: 'Orders', icon: PackageSearch },
          { href: '/contact', label: 'Support', icon: MessageCircle },
        ].map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                active ? 'text-[#800020]' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
              {tab.badge ? (
                <span className="absolute right-3 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D94A65] px-1 text-[9px] font-extrabold text-white">
                  {tab.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
