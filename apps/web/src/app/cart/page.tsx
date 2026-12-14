'use client';

import React from 'react';
import Link from 'next/link';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { formatPhpFromCentavos } from '@miyxmoto/shared';
import { useCart } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export default function CartPage() {
  const { items, totalCentavos, updateQuantity, removeItem } = useCart();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-[#101010]">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-neutral-300 bg-white p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-neutral-400" />
            <h2 className="mt-4 text-lg font-bold text-[#101010]">Your cart is empty</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Explore game top-ups, subscriptions, and digital essentials to get started.
            </p>
            <Link
              href="/products"
              className="btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
            >
              Browse Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="text-base font-extrabold text-[#101010] hover:text-[#800020]"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-sm font-semibold text-[#800020]">
                        {item.variationName}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Unit price: {formatPhpFromCentavos(item.unitPriceCentavos)}
                      </p>

                      {Object.keys(item.fieldValues).length > 0 && (
                        <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-xs">
                          <span className="block font-bold text-neutral-700">
                            Submitted Details:
                          </span>
                          <div className="mt-1 space-y-0.5 text-neutral-600">
                            {Object.entries(item.fieldValues).map(([k, v]) =>
                              v ? (
                                <div key={k}>
                                  <span className="font-medium">{k}:</span> {v}
                                </div>
                              ) : null,
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <span className="text-lg font-extrabold text-[#101010]">
                        {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center rounded-xl border border-neutral-300">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-2.5 py-1 text-sm font-bold"
                          >
                            -
                          </button>
                          <span className="px-2.5 py-1 text-sm font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-2.5 py-1 text-sm font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="rounded-xl p-2 text-neutral-400 hover:bg-red-50 hover:text-[#D94A65]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#101010]">Order Summary</h2>
                <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-4 text-sm">
                  <span className="text-neutral-600">Estimated Total</span>
                  <span className="text-xl font-extrabold text-[#800020]">
                    {formatPhpFromCentavos(totalCentavos)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  Final authoritative total is verified by the server at checkout.
                </p>
                <Link
                  href="/checkout"
                  className="btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold shadow"
                >
                  Proceed to Guest Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
