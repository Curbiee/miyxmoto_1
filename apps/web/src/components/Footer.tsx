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
    <footer className="mt-16 bg-[#2a000d] text-[#f4dfe4] dark:bg-[#21070f]">
      <div className="h-0.5 bg-[#800020]" />
      <div data-reveal className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-white/20 pb-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4">
              <img
                src="/logo-mark.png?v=2"
                alt={storeName}
                className="h-14 w-14 shrink-0 rounded-full object-cover sm:h-16 sm:w-16"
              />
              <div>
                <p className="font-serif text-2xl font-semibold text-white">{storeName}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f1a7b6]">
                  Digital goods · PHP
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#e4c9d0]">{description}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#e4c9d0]">
              <span>{contactEmail}</span>
              <span>{contactPhone}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 lg:col-span-7">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f1a7b6]">
                Storefront
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link href="/products" className="transition hover:text-white">All products</Link>
                </li>
                <li>
                  <Link href="/categories" className="transition hover:text-white">Categories</Link>
                </li>
                <li>
                  <Link href="/cart" className="transition hover:text-white">Shopping cart</Link>
                </li>
                <li>
                  <Link href="/orders" className="transition hover:text-white">Track an order</Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f1a7b6]">
                Support
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link href="/contact" className="transition hover:text-white">Contact us</Link>
                </li>
                <li>
                  <Link href="/admin" className="transition hover:text-white">Seller admin</Link>
                </li>
              </ul>
              {Object.entries(socialLinks).length > 0 && (
                <div className="mt-5 flex flex-wrap gap-3">
                  {Object.entries(socialLinks).map(([platform, url]) =>
                    url ? (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="border-b border-white/30 pb-0.5 text-xs capitalize text-[#e4c9d0] transition hover:border-white hover:text-white"
                      >
                        {platform}
                      </a>
                    ) : null,
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 text-xs text-[#c9a9b2]">
          <span>
            © {new Date().getFullYear()} {storeName}. All rights reserved.
          </span>
          <span>Manila, Philippines</span>
        </div>
      </div>
    </footer>
  );
}
