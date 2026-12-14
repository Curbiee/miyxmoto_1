'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Lock, QrCode, Smartphone } from 'lucide-react';
import {
  formatPhpFromCentavos,
  PaymentMethod,
  validateDynamicFieldValues,
} from '@miyxmoto/shared';
import { apiFetch } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DynamicFieldsRenderer } from '@/components/DynamicFieldsRenderer';

interface StoreSettingsPublic {
  enabledPaymentMethods: PaymentMethod[];
  manualPaymentInstructions: string;
}

interface CreatedOrderResponse {
  order: {
    id: string;
    orderRef: string;
    totalCentavos: number;
    status: string;
    paymentStatus: string;
    paymentMethod: PaymentMethod;
  };
  payment: {
    gatewayRef: string;
    checkoutUrl: string | null;
    qrData: string | null;
    expiresAt: string;
    isSandbox: boolean;
  };
}

export default function CheckoutPage() {
  const { items, totalCentavos, updateFieldValues, clearCart } = useCart();
  const [settings, setSettings] = useState<StoreSettingsPublic | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GCASH');
  const [itemFieldErrors, setItemFieldErrors] = useState<
    Record<string, Record<string, string>>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createdOrder, setCreatedOrder] = useState<CreatedOrderResponse | null>(null);
  const [manualRef, setManualRef] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<StoreSettingsPublic>('/api/store/settings')
      .then((s) => {
        setSettings(s);
        if (s.enabledPaymentMethods?.length) {
          setPaymentMethod(s.enabledPaymentMethods[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    // Frontend dynamic field validation
    const allErrors: Record<string, Record<string, string>> = {};
    for (const item of items) {
      const errs = validateDynamicFieldValues(item.customFields || [], item.fieldValues);
      if (Object.keys(errs).length > 0) {
        allErrors[item.id] = errs;
      }
    }
    if (Object.keys(allErrors).length > 0) {
      setItemFieldErrors(allErrors);
      setError('Please complete all required product fields before checking out.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiFetch<CreatedOrderResponse>('/api/store/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          paymentMethod,
          items: items.map((i) => ({
            productId: i.productId,
            variationId: i.variationId,
            quantity: i.quantity,
            fieldValues: i.fieldValues,
          })),
        }),
      });
      setCreatedOrder(result);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxVerify = async () => {
    if (!createdOrder) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/api/webhooks/sandbox-verify', {
        method: 'POST',
        body: JSON.stringify({ gatewayRef: createdOrder.payment.gatewayRef }),
      });
      setPaymentMessage(
        'Sandbox payment verified! Your order is now PAID and queued for seller fulfillment.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdOrder) return;
    setManualSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/store/orders/manual-proof', {
        method: 'POST',
        body: JSON.stringify({
          orderRef: createdOrder.order.orderRef,
          email: customerEmail,
          manualRef,
        }),
      });
      setPaymentMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit manual reference.');
    } finally {
      setManualSubmitting(false);
    }
  };

  const enabledMethods = settings?.enabledPaymentMethods || ['GCASH', 'QRPH', 'MANUAL'];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {createdOrder ? (
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10">
            <div className="flex items-center gap-3 text-[#800020]">
              <CheckCircle2 className="h-7 w-7" />
              <span className="text-sm font-bold uppercase tracking-wider">
                Order Created
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-[#101010] sm:text-3xl">
              Reference: {createdOrder.order.orderRef}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Authoritative Server Total:{' '}
              <strong className="text-[#101010]">
                {formatPhpFromCentavos(createdOrder.order.totalCentavos)}
              </strong>{' '}
              • Method: <strong>{createdOrder.order.paymentMethod}</strong>
            </p>

            {paymentMessage && (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                {paymentMessage}
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-[#D94A65]">
                {error}
              </div>
            )}

            {createdOrder.order.paymentMethod === 'MANUAL' ? (
              <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="text-base font-bold text-[#101010]">
                  Manual Payment Instructions
                </h2>
                <p className="mt-2 text-sm text-neutral-700">
                  {settings?.manualPaymentInstructions}
                </p>
                <form onSubmit={handleManualSubmit} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value)}
                    placeholder="Enter GCash / MariBank Reference Number"
                    className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#800020]"
                  />
                  <button
                    type="submit"
                    disabled={manualSubmitting}
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-50"
                  >
                    {manualSubmitting ? 'Submitting...' : 'Submit Reference for Admin Review'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="text-base font-bold text-[#101010]">
                  {createdOrder.order.paymentMethod === 'QRPH'
                    ? 'QR Ph Payment (MariBank & Compatible Banking Apps)'
                    : 'GCash Payment Session'}
                </h2>
                {createdOrder.payment.qrData && (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#800020]/40 bg-white p-4 text-center">
                    <QrCode className="mx-auto h-20 w-20 text-[#800020]" />
                    <p className="mt-2 text-xs font-semibold text-neutral-600">
                      Dynamic QR Ph Payload Ready ({createdOrder.payment.gatewayRef})
                    </p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-3">
                  {createdOrder.payment.checkoutUrl && !createdOrder.payment.isSandbox && (
                    <a
                      href={createdOrder.payment.checkoutUrl}
                      className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                    >
                      Continue to Payment Gateway →
                    </a>
                  )}
                  {createdOrder.payment.isSandbox && !paymentMessage && (
                    <button
                      type="button"
                      onClick={handleSandboxVerify}
                      disabled={submitting}
                      className="btn-primary rounded-xl px-5 py-3 text-sm font-bold"
                    >
                      {submitting
                        ? 'Verifying...'
                        : 'Simulate Verified Payment Webhook (Dev Sandbox)'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`/orders?ref=${encodeURIComponent(
                  createdOrder.order.orderRef,
                )}&email=${encodeURIComponent(customerEmail)}`}
                className="rounded-xl bg-[#101010] px-5 py-3 text-sm font-bold text-white hover:bg-[#800020]"
              >
                Track Order Status →
              </Link>
              <Link
                href="/products"
                className="rounded-xl border border-neutral-300 px-5 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
                <h1 className="text-2xl font-extrabold text-[#101010]">Guest Checkout</h1>
                <p className="mt-1 text-xs text-neutral-500">
                  No account required. Keep your email accurate for order tracking and receipts.
                </p>

                {error && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#D94A65]">
                    {error}
                  </div>
                )}

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#101010]">
                      Full Name <span className="text-[#D94A65]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Juan Dela Cruz"
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#800020]"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-[#101010]">
                        Email Address <span className="text-[#D94A65]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="juan@example.com"
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#800020]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#101010]">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0917 000 0000"
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#800020]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Product-Specific Dynamic Fields Review */}
              <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#101010]">
                  Product-Specific Information
                </h2>
                <div className="mt-4 space-y-6">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-neutral-200 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-[#101010]">
                            {item.productName}
                          </p>
                          <p className="text-xs font-semibold text-[#800020]">
                            {item.variationName} × {item.quantity}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold">
                          {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                        </span>
                      </div>
                      <DynamicFieldsRenderer
                        fields={item.customFields || []}
                        values={item.fieldValues}
                        onChange={(k, v) =>
                          updateFieldValues(item.id, { ...item.fieldValues, [k]: v })
                        }
                        errors={itemFieldErrors[item.id] || {}}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#101010]">
                  Select Payment Method
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {enabledMethods.map((method) => {
                    const selected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                          selected
                            ? 'border-[#800020] bg-[#800020]/5 ring-2 ring-[#800020]/20'
                            : 'border-neutral-200 hover:border-[#800020]/40'
                        }`}
                      >
                        {method === 'GCASH' ? (
                          <Smartphone className="h-5 w-5 text-[#800020]" />
                        ) : method === 'QRPH' ? (
                          <QrCode className="h-5 w-5 text-[#800020]" />
                        ) : (
                          <CreditCard className="h-5 w-5 text-[#800020]" />
                        )}
                        <span className="mt-2 text-sm font-bold text-[#101010]">
                          {method === 'QRPH'
                            ? 'QR Ph (MariBank)'
                            : method === 'GCASH'
                              ? 'GCash'
                              : 'Manual Payment'}
                        </span>
                        <span className="mt-0.5 text-[11px] text-neutral-500">
                          {method === 'MANUAL'
                            ? 'Admin-verified reference'
                            : 'Gateway verified'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#101010]">Order Review</h2>
                <div className="mt-4 space-y-3 border-b border-neutral-100 pb-4 text-sm">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between gap-2">
                      <span className="text-neutral-700">
                        {item.productName} ({item.variationName}) × {item.quantity}
                      </span>
                      <span className="font-bold">
                        {formatPhpFromCentavos(item.unitPriceCentavos * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-600">
                    Total (PHP)
                  </span>
                  <span className="text-2xl font-extrabold text-[#800020]">
                    {formatPhpFromCentavos(totalCentavos)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold shadow disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" />
                  {submitting ? 'Creating Order...' : 'Place Order & Proceed to Pay'}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
