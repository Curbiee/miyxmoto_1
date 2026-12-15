import React from 'react';
import Link from 'next/link';

interface FooterProps {
  storeName?: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks?: Record<string, string>;
}

export function Footer({
  storeName = 'MiyxMoto Shop',
  description = 'Fast, reliable digital products, game top-ups, and subscriptions in PHP.',
  contactEmail = 'support@miyxmoto.shop',
  contactPhone = '+63 917 888 0199',
  socialLinks = {},
}: FooterProps) {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-[#800020]/40 bg-[#101010] text-neutral-300">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top,rgba(217,74,101,0.24),transparent_65%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:44px_44px]" />
      <div className="relative h-1 bg-gradient-to-r from-[#4A0018] via-[#D94A65] to-[#800020]" />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={storeName}
              className="h-10 w-10 rounded-full border border-[#D94A65] object-cover shadow-[0_0_0_3px_rgba(217,74,101,0.12)]"
            />
            <span className="text-lg font-bold text-white">{storeName}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-neutral-400">{description}</p>
          <p className="mt-3 inline-block rounded-full border border-[#D94A65]/30 bg-[#4A0018] px-3 py-1 text-xs font-semibold text-white">
            PHP (₱) • Asia/Manila (GMT+8)
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Storefront
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="transition hover:text-[#D94A65]">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/categories" className="transition hover:text-[#D94A65]">
                Categories
              </Link>
            </li>
            <li>
              <Link href="/orders" className="transition hover:text-[#D94A65]">
                Track My Order
              </Link>
            </li>
            <li>
              <Link href="/cart" className="transition hover:text-[#D94A65]">
                Shopping Cart
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Customer Support
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-neutral-400">
            <li>Email: {contactEmail}</li>
            <li>Phone: {contactPhone}</li>
            <li>
              <Link href="/contact" className="text-[#D94A65] hover:underline">
                Contact Us →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Connect & Admin
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(socialLinks).map(([platform, url]) =>
              url ? (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium capitalize text-neutral-200 transition hover:border-[#D94A65] hover:bg-[#800020]/20 hover:text-white"
                >
                  {platform}
                </a>
              ) : null,
            )}
          </div>
          <div className="mt-6">
            <Link
              href="/admin"
              className="text-xs font-medium text-neutral-500 hover:text-neutral-300"
            >
              Seller Admin Portal →
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-neutral-800 px-4 py-4 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} {storeName}. All rights reserved.
      </div>
    </footer>
  );
}
