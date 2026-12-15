'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, PackageCheck, Search, Star } from 'lucide-react';
import {
  formatManilaDateTime,
  formatPhpFromCentavos,
  OrderStatus,
} from '@miyxmoto/shared';
import { apiFetch, API_URL } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { ListSkeleton, Spinner } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

interface TrackedOrder {
  orderRef: string;
  customerName: string;
  totalCentavos: number;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  customerNote: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  items: Array<{
    id: string;
    productId: string;
    productNameSnapshot: string;
    variationNameSnapshot: string;
    unitPriceCentavos: number;
    quantity: number;
    subtotalCentavos: number;
  }>;
  fieldValues: Array<{ label: string; value: string }>;
  statusHistory: Array<{
    toStatus: string;
    customerMessage: string | null;
    createdAt: string;
  }>;
  reviewedProductIds: string[];
  canReview: boolean;
}

const PROGRESS_STEPS = [
  { key: 'SUBMITTED', label: 'Order Submitted' },
  { key: 'PAID', label: 'Payment Confirmed' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'COMPLETED', label: 'Completed' },
];

function getStepIndex(status: OrderStatus, paymentStatus: string): number {
  if (status === 'COMPLETED') return 3;
  if (status === 'PROCESSING') return 2;
  if (status === 'PAID' || paymentStatus === 'PAID') return 1;
  return 0;
}

function OrdersTrackingContent() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const [orderRef, setOrderRef] = useState(searchParams.get('ref') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [reviewProductId, setReviewProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const trackOrder = async (
    refToUse: string,
    emailToUse: string,
    options?: { silent?: boolean; notifyError?: boolean },
  ) => {
    if (!refToUse.trim() || !emailToUse.trim()) return;
    if (!options?.silent) setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ order: TrackedOrder }>('/api/store/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderRef: refToUse.trim(), email: emailToUse.trim() }),
      });
      setOrder(res.order);
      if (res.order.items.length > 0 && !reviewProductId) {
        setReviewProductId(res.order.items[0].productId);
      }
    } catch (err) {
      setOrder(null);
      const message = err instanceof Error ? err.message : 'Order not found';
      setError(message);
      if (options?.notifyError) toast.error(message, 'Could not track order');
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('ref') && searchParams.get('email')) {
      trackOrder(searchParams.get('ref')!, searchParams.get('email')!);
    }
  }, []);

  useEffect(() => {
    if (!order) return;
    const es = new EventSource(`${API_URL}/api/events`);
    es.addEventListener('order.updated', (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        if (parsed.payload?.orderRef === order.orderRef) {
          // Silent refresh to avoid toast spam during SSE updates.
          void trackOrder(orderRef, email, { silent: true });
        }
      } catch {
        // Ignore parse error
      }
    });
    return () => es.close();
  }, [order?.orderRef, orderRef, email]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void trackOrder(orderRef, email, { notifyError: true });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setReviewMsg(null);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/store/orders/track/review', {
        method: 'POST',
        body: JSON.stringify({
          orderRef: order.orderRef,
          email,
          productId: reviewProductId,
          rating,
          comment,
        }),
      });
      setReviewMsg(res.message);
      setComment('');
      toast.success(res.message || 'Review submitted.', 'Review received');
      await trackOrder(order.orderRef, email, { silent: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not submit review';
      setError(message);
      toast.error(message, 'Review not submitted');
    }
  };

  const activeStep = order ? getStepIndex(order.status, order.paymentStatus) : 0;

  return (
    <PageShell title="Track Order" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="mx-auto w-full max-w-4xl">
        <div className="card p-5 sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#101010] sm:text-3xl">
            Track Your Order
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Enter your unique Order Reference and the Email Address used at checkout.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="Order Reference (e.g. MXM-DEMO-0001)"
              className="min-h-11 rounded-xl border border-neutral-300 px-3.5 py-3 text-sm outline-none focus:border-[#800020] sm:col-span-5"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Checkout Email (e.g. aria@example.com)"
              className="min-h-11 rounded-xl border border-neutral-300 px-3.5 py-3 text-sm outline-none focus:border-[#800020] sm:col-span-5"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold sm:col-span-2"
            >
              <Search className="h-4 w-4" />
              {loading ? (
                <>
                  Tracking
                  <span className="loading-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </>
              ) : (
                'Track'
              )}
            </button>
          </form>

          {loading && !order && (
            <div className="mt-5">
              <Spinner label="Fetching your order..." />
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#D94A65] dark:border-[#D94A65]/40 dark:bg-[#D94A65]/10 dark:text-[#F1A7B6]">
              {error}
            </div>
          )}
        </div>

        {order && (
          <div className="mt-6 space-y-6">
            {/* Progress Tracker */}
            <div className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#800020]">
                    {order.orderRef}
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className="status-pulse-dot"
                      aria-hidden="true"
                      style={{
                        backgroundColor: ['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(order.status)
                          ? '#D94A65'
                          : order.status === 'COMPLETED'
                            ? '#10b981'
                            : '#800020',
                      }}
                    />
                    <h2 key={order.status} className="status-pop text-xl font-extrabold text-[#101010]">
                      Status: {order.status.replace('_', ' ')}
                    </h2>
                  </div>
                </div>
                <div className="text-right text-xs text-neutral-500">
                  <div>Ordered: {formatManilaDateTime(order.createdAt)}</div>
                  <div>Last Update: {formatManilaDateTime(order.updatedAt)}</div>
                  {order.completedAt && (
                    <div>Completed: {formatManilaDateTime(order.completedAt)}</div>
                  )}
                </div>
              </div>

              {!['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(order.status) && (
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const done = idx <= activeStep;
                    const isCurrent = idx === activeStep;
                    return (
                      <div
                        key={`${step.key}-${isCurrent ? order.status : 'idle'}`}
                        className={`rounded-2xl border p-3 text-center ${
                          done
                            ? 'border-[#800020] bg-[#800020]/5 text-[#800020]'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-500'
                        } ${isCurrent ? 'status-pop' : ''}`}
                      >
                        <div className="relative mx-auto inline-flex">
                          {done ? (
                            <CheckCircle2 className="mx-auto h-5 w-5" />
                          ) : (
                            <Clock className="mx-auto h-5 w-5" />
                          )}
                          {isCurrent ? (
                            <span
                              className="status-pulse-dot absolute -right-2 -top-1"
                              aria-hidden="true"
                              style={{ backgroundColor: done ? '#800020' : '#9ca3af' }}
                            />
                          ) : null}
                        </div>
                        <span className="mt-1.5 block text-[11px] font-bold sm:text-xs">{step.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {order.customerNote && (
                <div className="mt-4 rounded-2xl bg-[#800020]/5 p-4 text-sm text-[#4A0018]">
                  <strong>Seller Update:</strong> {order.customerNote}
                </div>
              )}
            </div>

            {/* Items & Submitted Fields */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="card p-5 sm:p-6">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#101010]">
                  <PackageCheck className="h-5 w-5 text-[#800020]" /> Purchased Items
                </h3>
                <div className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between border-b border-neutral-100 pb-2 text-sm"
                    >
                      <div>
                        <div className="font-bold">{item.productNameSnapshot}</div>
                        <div className="text-xs text-neutral-500">
                          {item.variationNameSnapshot} × {item.quantity}
                        </div>
                      </div>
                      <div className="font-bold">
                        {formatPhpFromCentavos(item.subtotalCentavos)}
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 text-base font-extrabold">
                    <span>Total ({order.paymentMethod})</span>
                    <span className="text-[#800020]">
                      {formatPhpFromCentavos(order.totalCentavos)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card p-5 sm:p-6">
                <h3 className="text-base font-extrabold text-[#101010]">
                  Status Timeline
                </h3>
                <div className="mt-4 space-y-3">
                  {order.statusHistory.map((h, idx) => (
                    <div key={idx} className="border-l-2 border-[#800020] pl-3 text-xs">
                      <div className="font-bold text-[#101010]">
                        {h.toStatus.replace('_', ' ')}
                      </div>
                      {h.customerMessage && (
                        <div className="text-neutral-600">{h.customerMessage}</div>
                      )}
                      <div className="text-neutral-400">
                        {formatManilaDateTime(h.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Post-Completion Review */}
            {order.canReview && (
              <div className="card p-5 sm:p-6">
                <h3 className="text-lg font-extrabold text-[#101010]">
                  Leave a Product Review
                </h3>
                {reviewMsg && (
                  <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
                    {reviewMsg}
                  </div>
                )}
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Rating:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="min-h-11 min-w-11 p-2"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-neutral-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with MiyxMoto Shop..."
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#800020]"
                  />
                  <button
                    type="submit"
                    className="btn-primary flex min-h-11 w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold sm:w-auto"
                  >
                    Submit Review
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-4xl p-5 sm:p-8"><ListSkeleton rows={3} /></div>}>
      <OrdersTrackingContent />
    </Suspense>
  );
}
