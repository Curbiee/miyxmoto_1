'use client';

import React from 'react';
import Link from 'next/link';
import { Trash2, ShoppingBag, ArrowRight, ShieldCheck, Lock, Sparkles, Minus, Plus } from 'lucide-react';
import { formatPhpFromCentavos } from '@miyxmoto/shared';
import { useCart } from '@/context/CartContext';
import { PageShell } from '@/components/PageShell';
import { useToast } from '@/components/Toast';

export default function CartPage() {
  const { items, totalCentavos, updateQuantity, removeItem } = useCart();
  const toast = useToast();

  return (
    <PageShell title="Cart" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Heading banner */}
        <div className="relative overflow-hidden rounded-3xl border border-[#f1a7b6]/15 bg-[radial-gradient(circle_at_12%_20%,rgba(217,74,101,0.28),transparent_35%),linear-gradient(135deg,#2a000d_0%,#800020_50%,#14080b_100%)] px-5 py-6 text-white shadow-[0_18px_45px_rgba(74,0,24,0.25)] sm:px-8 sm:py-7">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#f1a7b6]/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:28px_28px]" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#f1a7b6]/30 bg-black/20 px-3 py-1 text-[10px] font-extrabold tracking-[0.16em] text-[#fde7ec] backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-[#f1a7b6]" />
                SECURE CART
              </p>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">Your Cart</h1>
              <p className="mt-2 max-w-xl text-sm text-[#f3dbe1]">
                Review your game credits and digital goods before secure guest checkout.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#f3dbe1]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
                <span className="live-dot !bg-emerald-400" />
                Ready for checkout
              </span>
              {items.length > 0 && (
                <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold backdrop-blur">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="mt-8 overflow-hidden rounded-3xl border border-dashed border-neutral-300 bg-white p-8 text-center shadow-sm dark:border-[#4a2f36] dark:bg-[#1b1115] sm:p-14">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#800020]/10 text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h2 className="mt-5 text-xl font-extrabold text-[#101010] dark:text-[#f7f2f3]">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-500 dark:text-[#bdaeb2]">
              Explore game top-ups, subscriptions, and digital essentials. Pick your credits and check out in minutes.
            </p>
            <Link
              href="/products"
              className="btn-primary mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold shadow-[0_12px_28px_rgba(128,0,32,0.25)] sm:w-auto"
            >
              Browse Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500 dark:text-[#bdaeb2]">
                  Cart items
                </p>
                <p className="text-xs text-neutral-500 dark:text-[#bdaeb2]">Prices shown per unit</p>
              </div>

              {items.map((item) => (
                <div
                  key={item.id}
                  className="group card relative overflow-hidden p-4 transition hover:border-[#800020]/20 hover:shadow-[0_14px_32px_rgba(80,0,24,0.10)] dark:bg-[#1b1115] dark:hover:border-[#d94a65]/25 sm:p-5"
                >
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#800020] to-[#d94a65] opacity-70" />
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Thumbnail */}
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="relative h-24 w-full shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-[linear-gradient(150deg,#4a0018_0%,#800020_55%,#210008_100%)] sm:h-28 sm:w-28 dark:border-[#3a242b]"
                    >
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-3 text-center">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#f7d7de]">
                            {item.productName}
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-start gap-2">
                          <Link
                            href={`/products/${item.productSlug}`}
                            className="text-base font-extrabold tracking-tight text-[#101010] transition hover:text-[#800020] dark:text-[#f7f2f3] dark:hover:text-[#f1a7b6]"
                          >
                            {item.productName}
                          </Link>
                          <span className="inline-flex items-center rounded-full border border-[#800020]/15 bg-[#800020]/5 px-2.5 py-0.5 text-[10px] font-bold text-[#800020] dark:border-[#d94a65]/25 dark:bg-[#d94a65]/10 dark:text-[#f1a7b6]">
                            Digital
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#800020] dark:text-[#f1a7b6]">
                          {item.variationName}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500 dark:text-[#bdaeb2]">
                          Unit price: <span className="font-semibold text-neutral-700 dark:text-[#d6c7cb]">{formatPhpFromCentavos(item.unitPriceCentavos)}</span>
                        </p>

                        {Object.keys(item.fieldValues).length > 0 && (
                          <div className="mt-3 rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3 text-xs dark:border-[#3a242b] dark:bg-[#160e11]">
                            <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-neutral-500 dark:text-[#bdaeb2]">
                              Delivery details
                            </span>
                            <div className="mt-2 space-y-1 text-neutral-700 dark:text-[#d6c7cb]">
                              {Object.entries(item.fieldValues).map(([k, v]) =>
                                v ? (
                                  <div key={k} className="flex gap-2">
                                    <span className="min-w-20 shrink-0 font-medium text-neutral-500 dark:text-[#bdaeb2]">{k}:</span>
                                    <span className="break-all font-semibold">{v}</span>
                                  </div>
                                ) : null,
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-4 border-t border-neutral-100 pt-3 dark:border-[#3a242b] sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-[#bdaeb2]">Line total</p>
                          <span className="mt-0.5 block text-xl font-extrabold tracking-tight text-[#101010] dark:text-[#f7f2f3]">
                            {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-xl border border-neutral-300 bg-white p-1 shadow-sm dark:border-[#4a2f36] dark:bg-[#160e11]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-700 transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="min-w-9 px-1 text-center text-sm font-extrabold text-[#101010] dark:text-[#f7f2f3]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-700 transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              removeItem(item.id);
                              toast.info(`${item.productName} removed from your cart.`);
                            }}
                            aria-label="Remove item"
                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-neutral-400 transition hover:border-red-200 hover:bg-red-50 hover:text-[#D94A65] dark:hover:border-[#D94A65]/20 dark:hover:bg-[#D94A65]/10 dark:hover:text-[#F1A7B6]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-1 py-2 text-sm font-semibold text-neutral-600 transition hover:text-[#800020] dark:text-[#bdaeb2] dark:hover:text-[#f1a7b6]"
              >
                <ArrowRight className="h-4 w-4 rotate-180" />
                Continue shopping
              </Link>
            </div>

            <div className="lg:col-span-4">
              <div className="card card-accent-top overflow-hidden p-5 dark:bg-[#1b1115] sm:p-6 lg:sticky lg:top-24">
                <p className="eyebrow">Checkout</p>
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#101010] dark:text-[#f7f2f3]">Order Summary</h2>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#bdaeb2]">Confirm your items before placing the order.</p>

                <div className="mt-5 space-y-3 border-t border-neutral-100 pt-5 text-sm dark:border-[#3a242b]">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-600 dark:text-[#d6c7cb]">Items</span>
                    <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">
                      {items.reduce((sum, i) => sum + i.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-600 dark:text-[#d6c7cb]">Processing</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">Manual fast fulfillment</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-dashed border-neutral-200 pt-4 dark:border-[#3a242b]">
                    <span className="text-sm font-bold text-[#101010] dark:text-[#f7f2f3]">Estimated Total</span>
                    <span className="text-2xl font-extrabold tracking-tight text-[#800020] dark:text-[#f1a7b6]">
                      {formatPhpFromCentavos(totalCentavos)}
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-neutral-500 dark:text-[#bdaeb2]">
                  Final authoritative total is verified by the server at checkout.
                </p>

                <Link
                  href="/checkout"
                  className="group relative mt-6 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#800020] via-[#9a1238] to-[#d94a65] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_14px_30px_rgba(128,0,32,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(128,0,32,0.45)]"
                >
                  <span className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_45%,transparent_65%)] opacity-0 transition duration-500 group-hover:translate-x-8 group-hover:opacity-100" />
                  <Lock className="relative h-4 w-4" />
                  <span className="relative">Proceed to Guest Checkout</span>
                  <ArrowRight className="relative h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>

                <div className="mt-5 space-y-2.5 rounded-2xl border border-neutral-200/80 bg-neutral-50/80 p-4 text-xs dark:border-[#3a242b] dark:bg-[#160e11]">
                  <div className="flex items-center gap-2 text-neutral-700 dark:text-[#d6c7cb]">
                    <ShieldCheck className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" />
                    <span className="font-medium">No account or password required</span>
                  </div>
                  <div className="flex items-center gap-2 text-neutral-700 dark:text-[#d6c7cb]">
                    <Sparkles className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" />
                    <span className="font-medium">Premium digital goods, handled manually</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
