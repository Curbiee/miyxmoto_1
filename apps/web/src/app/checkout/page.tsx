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
import { PageShell } from '@/components/PageShell';
import { DynamicFieldsRenderer } from '@/components/DynamicFieldsRenderer';
import { ListSkeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

interface StoreSettingsPublic {
  enabledPaymentMethods: PaymentMethod[];
  manualPaymentInstructions: string;
  gcashAccountName?: string | null;
  gcashAccountNumber?: string | null;
  gcashQrUrl?: string | null;
  maribankAccountName?: string | null;
  maribankAccountNumber?: string | null;
  maribankQrUrl?: string | null;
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
  const toast = useToast();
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
  const [manualProofUrl, setManualProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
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
      toast.error('Your cart is empty.', 'Checkout unavailable');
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
      toast.error('Please complete all required product fields.', 'Missing details');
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
      toast.success(
        `Order ${result.order.orderRef} was created. Complete your payment to continue.`,
        'Order placed',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed.';
      setError(message);
      toast.error(message, 'Order submission failed');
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
      toast.success('Sandbox payment verified successfully.', 'Payment confirmed');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification failed.';
      setError(message);
      toast.error(message, 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('screenshot', file);
      const res = await apiFetch<{ url: string }>('/api/store/orders/upload-proof', {
        method: 'POST',
        body: fd,
      });
      setManualProofUrl(res.url);
      toast.success('Receipt screenshot uploaded.', 'Upload complete');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Screenshot upload failed.';
      setError(message);
      toast.error(message, 'Upload failed');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdOrder) return;
    if (!manualRef.trim() && !manualProofUrl) {
      setError('Please upload your receipt screenshot or enter your reference number.');
      toast.error('Add a receipt screenshot or reference number.', 'Proof required');
      return;
    }
    setManualSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/store/orders/manual-proof', {
        method: 'POST',
        body: JSON.stringify({
          orderRef: createdOrder.order.orderRef,
          email: customerEmail,
          manualRef: manualRef.trim(),
          manualProofUrl: manualProofUrl || null,
        }),
      });
      setPaymentMessage(res.message);
      toast.success(res.message || 'Payment proof submitted for review.', 'Proof submitted');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit payment proof.';
      setError(message);
      toast.error(message, 'Proof submission failed');
    } finally {
      setManualSubmitting(false);
    }
  };

  const enabledMethods = settings?.enabledPaymentMethods || ['GCASH', 'QRPH', 'MANUAL'];

  return (
    <PageShell title="Checkout" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="mx-auto w-full max-w-5xl">
        {createdOrder ? (
          <div className="card p-5 sm:p-10">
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

            {createdOrder.payment.checkoutUrl && !createdOrder.payment.isSandbox ? (
              <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="text-base font-bold text-[#101010]">
                  Complete Payment via Gateway
                </h2>
                <a
                  href={createdOrder.payment.checkoutUrl}
                  className="btn-primary mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold sm:w-auto"
                >
                  Continue to Payment Gateway →
                </a>
              </div>
            ) : (
              <div className="mt-6 space-y-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <div>
                  <h2 className="text-lg font-extrabold text-[#101010]">
                    {createdOrder.order.paymentMethod === 'GCASH'
                      ? 'Pay via GCash'
                      : createdOrder.order.paymentMethod === 'QRPH'
                        ? 'Pay via MariBank / QR Ph'
                        : 'Manual Payment Instructions'}
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    {settings?.manualPaymentInstructions}
                  </p>
                </div>

                {/* Emphasized Exact Amount Banner */}
                <div className="rounded-2xl bg-[#800020] p-5 text-center text-white shadow-sm sm:p-6">
                  <span className="block text-xs font-bold uppercase tracking-wider text-pink-100">
                    Exact Amount to Send
                  </span>
                  <span className="mt-1 block text-3xl font-extrabold tracking-tight">
                    {formatPhpFromCentavos(createdOrder.order.totalCentavos)}
                  </span>
                  <span className="mt-1 block text-[11px] text-pink-100">
                    Please send the exact PHP amount shown above to avoid delays.
                  </span>
                </div>

                {/* Seller GCash Card */}
                {createdOrder.order.paymentMethod === 'GCASH' && (
                  <div className="rounded-2xl border border-[#800020]/20 bg-white p-4 sm:p-5">
                    <div className="grid items-center gap-4 sm:grid-cols-2">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#800020]">
                          Seller GCash Details
                        </span>
                        <p className="mt-2 text-sm text-neutral-600">Account Name:</p>
                        <p className="text-base font-extrabold text-[#101010]">
                          {settings?.gcashAccountName || 'Not yet set in Admin Settings'}
                        </p>
                        <p className="mt-2 text-sm text-neutral-600">GCash Number:</p>
                        <p className="text-lg font-extrabold text-[#800020]">
                          {settings?.gcashAccountNumber || 'Not yet set in Admin Settings'}
                        </p>
                      </div>
                      {settings?.gcashQrUrl && (
                        <div className="flex flex-col items-center">
                          <img
                            src={settings.gcashQrUrl}
                            alt="Seller GCash QR Code"
                            className="h-40 w-40 rounded-xl border border-neutral-200 object-contain sm:h-48 sm:w-48"
                          />
                          <span className="mt-1 text-xs text-neutral-500">
                            Scan with GCash App
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Seller MariBank Card */}
                {createdOrder.order.paymentMethod === 'QRPH' && (
                  <div className="rounded-2xl border border-[#800020]/20 bg-white p-4 sm:p-5">
                    <div className="grid items-center gap-4 sm:grid-cols-2">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#800020]">
                          Seller MariBank / QR Ph Details
                        </span>
                        <p className="mt-2 text-sm text-neutral-600">Account Name:</p>
                        <p className="text-base font-extrabold text-[#101010]">
                          {settings?.maribankAccountName || 'Not yet set in Admin Settings'}
                        </p>
                        <p className="mt-2 text-sm text-neutral-600">Account / Number:</p>
                        <p className="text-lg font-extrabold text-[#800020]">
                          {settings?.maribankAccountNumber || 'Not yet set in Admin Settings'}
                        </p>
                      </div>
                      {settings?.maribankQrUrl && (
                        <div className="flex flex-col items-center">
                          <img
                            src={settings.maribankQrUrl}
                            alt="Seller MariBank QR Code"
                            className="h-40 w-40 rounded-xl border border-neutral-200 object-contain sm:h-48 sm:w-48"
                          />
                          <span className="mt-1 text-xs text-neutral-500">
                            Scan with MariBank / QR Ph App
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Receipt Screenshot + Reference Submission */}
                {!paymentMessage && (
                  <form onSubmit={handleManualSubmit} className="space-y-4 border-t border-neutral-200 pt-4">
                    <div>
                      <label className="block text-sm font-bold text-[#101010]">
                        1. Upload Receipt Screenshot <span className="text-[#D94A65]">*</span>
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleProofUpload}
                        className="mt-1.5 block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs sm:text-sm"
                      />
                      {uploadingProof && (
                        <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-[#800020] dark:text-[#F1A7B6]">
                          Uploading screenshot
                          <span className="loading-dots" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        </p>
                      )}
                      {manualProofUrl && (
                        <img
                          src={manualProofUrl}
                          alt="Uploaded Receipt Preview"
                          className="mt-2 h-32 w-full max-w-xs rounded-xl border border-neutral-200 bg-white object-contain"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#101010]">
                        2. Reference Number
                      </label>
                      <input
                        type="text"
                        value={manualRef}
                        onChange={(e) => setManualRef(e.target.value)}
                        placeholder="Enter GCash / MariBank Reference Number"
                        className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#800020]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={manualSubmitting || uploadingProof}
                      className="btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50 sm:w-auto"
                    >
                      {manualSubmitting ? (
                        <>
                          Submitting Proof
                          <span className="loading-dots" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        </>
                      ) : (
                        'Submit Receipt & Reference for Admin Review'
                      )}
                    </button>
                  </form>
                )}

                {createdOrder.payment.isSandbox && !paymentMessage && (
                  <div className="border-t border-neutral-200 pt-3">
                    <button
                      type="button"
                      onClick={handleSandboxVerify}
                      disabled={submitting}
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-neutral-500 underline hover:text-[#800020] dark:text-neutral-400 dark:hover:text-[#F1A7B6]"
                    >
                      {submitting ? (
                        <>
                          Verifying
                          <span className="loading-dots" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        </>
                      ) : (
                        'Dev Test Only: Simulate Instant Gateway Webhook'
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <Link
                href={`/orders?ref=${encodeURIComponent(
                  createdOrder.order.orderRef,
                )}&email=${encodeURIComponent(customerEmail)}`}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#101010] px-5 py-3 text-sm font-bold text-white hover:bg-[#800020] sm:w-auto"
              >
                Track Order Status →
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-neutral-300 px-5 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 sm:w-auto"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid gap-8 lg:grid-cols-12" aria-busy={!settings}>
            <div className="space-y-6 lg:col-span-7">
              {!settings && <ListSkeleton rows={3} />}
              <div className="card p-5 sm:p-6">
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
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-3 text-sm outline-none focus:border-[#800020]"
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
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-3 text-sm outline-none focus:border-[#800020]"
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
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-3 text-sm outline-none focus:border-[#800020]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Product-Specific Dynamic Fields Review */}
              <div className="card p-5 sm:p-6">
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
              <div className="card p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-neutral-200 pb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-600 dark:border-[#3a242b] dark:text-[#d6c7cb]">
                  <span className="inline-flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" /> Guest checkout
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" /> GCash &amp; QR Ph
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#800020] dark:text-[#f1a7b6]" /> Order tracking
                  </span>
                </div>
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
                        className={`flex min-h-[92px] w-full flex-col items-start rounded-2xl border p-4 text-left transition ${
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
                            ? 'MariBank (QR Ph)'
                            : method === 'GCASH'
                              ? 'GCash'
                              : 'Manual Payment'}
                        </span>
                        <span className="mt-0.5 text-[11px] text-neutral-500">
                          {method === 'MANUAL'
                            ? 'Reference & screenshot'
                            : 'Scan QR & upload receipt'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5">
              <div className="card p-5 sm:p-6 lg:sticky lg:top-24">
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
                  {submitting ? (
                    <>
                      Creating Order
                      <span className="loading-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    </>
                  ) : (
                    'Place Order & Proceed to Pay'
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </PageShell>
  );
}
