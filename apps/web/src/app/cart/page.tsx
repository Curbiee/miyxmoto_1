'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatPhpFromCentavos } from '@miyxmoto/shared';
import { useCart } from '@/context/CartContext';
import { PageShell } from '@/components/PageShell';
import { useToast } from '@/components/Toast';

export default function CartPage() {
  const { items, totalCentavos, updateQuantity, removeItem } = useCart();
  const toast = useToast();
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <PageShell title="Cart" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="mx-auto w-full max-w-6xl">
        <div data-reveal className="border-b border-neutral-200 pb-6 dark:border-[#3a242b] sm:pb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span aria-hidden="true" className="rule-draw mb-4 block h-0.5 w-12 bg-[#800020] dark:bg-[#d94a65]" />
              <p className="eyebrow">Cart</p>
              <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-5xl">
                Review your order
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                Check the items and delivery details before you continue to checkout.
              </p>
            </div>
            {items.length > 0 && (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">{itemCount}</span>{' '}
                {itemCount === 1 ? 'item' : 'items'}
              </p>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="mt-10 border border-neutral-200 bg-white px-6 py-14 text-center dark:border-[#3a242b] dark:bg-[#1b1115]">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-neutral-200 text-neutral-500 dark:border-[#4a2f36] dark:text-neutral-400">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-serif text-2xl font-semibold text-[#101010] dark:text-[#f7f2f3]">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              When you add a product, it will show up here.
            </p>
            <Link href="/products" className="btn-primary mt-7 inline-flex min-h-11 items-center gap-2 px-6 text-sm font-semibold">
              Browse products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-8">
              <div className="hidden border-b border-neutral-200 pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-[#3a242b] dark:text-neutral-400 sm:grid sm:grid-cols-12 sm:gap-4">
                <span className="col-span-6">Product</span>
                <span className="col-span-3 text-center">Quantity</span>
                <span className="col-span-3 text-right">Total</span>
              </div>

              <div className="divide-y divide-neutral-200 border-b border-neutral-200 dark:divide-[#3a242b] dark:border-[#3a242b]">
                {items.map((item) => (
                  <div key={item.id} className="grid gap-4 py-5 sm:grid-cols-12 sm:items-start sm:gap-4 sm:py-6">
                    <div className="sm:col-span-6">
                      <div className="flex gap-4">
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="h-24 w-20 shrink-0 overflow-hidden border border-neutral-200 bg-[#efe8e6] dark:border-[#3a242b] dark:bg-[#241418] sm:h-28 sm:w-24"
                        >
                          {item.productImage ? (
                            <img src={item.productImage} alt={item.productName} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-end bg-[#4A0018] p-2">
                              <span className="font-serif text-lg font-semibold text-[#f5e8ea]">
                                {item.productName.slice(0, 2).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/products/${item.productSlug}`}
                            className="text-base font-semibold text-[#101010] transition hover:text-[#800020] dark:text-[#f7f2f3] dark:hover:text-[#f1a7b6]"
                          >
                            {item.productName}
                          </Link>
                          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{item.variationName}</p>
                          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                            {formatPhpFromCentavos(item.unitPriceCentavos)} each
                          </p>

                          {Object.keys(item.fieldValues).length > 0 && (
                            <dl className="mt-3 space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                              {Object.entries(item.fieldValues).map(([k, v]) =>
                                v ? (
                                  <div key={k} className="flex gap-2">
                                    <dt className="shrink-0 text-neutral-500 dark:text-neutral-400">{k}:</dt>
                                    <dd className="break-all">{v}</dd>
                                  </div>
                                ) : null,
                              )}
                            </dl>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              removeItem(item.id);
                              toast.info(`${item.productName} removed from your cart.`);
                            }}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 underline decoration-neutral-300 underline-offset-4 transition hover:text-[#800020] dark:text-neutral-400 dark:decoration-neutral-600 dark:hover:text-[#f1a7b6]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:col-span-3 sm:justify-center">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400 sm:hidden">Quantity</span>
                      <div className="inline-flex items-center border border-neutral-300 bg-white dark:border-[#4a2f36] dark:bg-[#1b1115]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-10 w-10 items-center justify-center text-neutral-700 transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-10 border-x border-neutral-300 px-2 text-center text-sm font-semibold text-[#101010] dark:border-[#4a2f36] dark:text-[#f7f2f3]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex h-10 w-10 items-center justify-center text-neutral-700 transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:col-span-3 sm:justify-end">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400 sm:hidden">Total</span>
                      <span className="text-base font-semibold text-[#101010] dark:text-[#f7f2f3]">
                        {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/products"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-neutral-600 transition hover:text-[#800020] dark:text-neutral-300 dark:hover:text-[#f1a7b6]"
              >
                <ArrowRight className="h-4 w-4 rotate-180" />
                Continue shopping
              </Link>
            </div>

            <div className="lg:col-span-4">
              <div
                data-reveal
                style={{ '--reveal-delay': '120ms' } as React.CSSProperties}
                className="overflow-hidden border border-neutral-200 bg-white dark:border-[#3a242b] dark:bg-[#1b1115] lg:sticky lg:top-24"
              >
                <div className="maroon-ink px-5 py-5 sm:px-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">Summary</p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight">Order total</h2>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-neutral-600 dark:text-neutral-300">Items</span>
                      <span className="font-medium text-[#101010] dark:text-[#f7f2f3]">{itemCount}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-neutral-600 dark:text-neutral-300">Fulfillment</span>
                      <span className="text-right font-medium text-[#101010] dark:text-[#f7f2f3]">Manual, after payment is confirmed</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-t border-neutral-200 pt-4 dark:border-[#3a242b]">
                      <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">Total</span>
                      <span className="text-2xl font-semibold tracking-tight text-[#4A0018] dark:text-[#f1a7b6]">
                        {formatPhpFromCentavos(totalCentavos)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                    Final total is confirmed by the server during checkout.
                  </p>

                  <Link
                    href="/checkout"
                    className="btn-primary mt-6 flex min-h-12 w-full items-center justify-center gap-2 px-5 text-sm font-semibold"
                  >
                    Continue to checkout <ArrowRight className="h-4 w-4" />
                  </Link>

                  <p className="mt-4 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                    Guest checkout. Pay with GCash or QR Ph.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
