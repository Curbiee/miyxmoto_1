'use client';

import React, { useEffect, useState } from 'react';
import {
  ALLOWED_ORDER_TRANSITIONS,
  formatManilaDateTime,
  formatPhpFromCentavos,
  isSensitiveOrderTransition,
  ORDER_STATUSES,
  OrderStatus,
  PAYMENT_METHODS,
} from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken, API_URL } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';
import { useToast } from '@/components/Toast';
import { ListSkeleton } from '@/components/Skeleton';

interface AdminOrder {
  id: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  totalCentavos: number;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  internalNotes: string | null;
  customerNote: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variationNameSnapshot: string;
    quantity: number;
    subtotalCentavos: number;
  }>;
  fieldValues: Array<{ id: string; label: string; value: string }>;
  payments: Array<{
    id: string;
    gatewayRef: string | null;
    manualRef: string | null;
    manualProofUrl: string | null;
    status: string;
  }>;
}

const statusTone = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'CANCELLED':
      return 'bg-red-50 text-[#D94A65] ring-red-200';
    case 'PAID':
    case 'PROCESSING':
      return 'bg-amber-50 text-amber-800 ring-amber-200';
    case 'PENDING_PAYMENT':
      return 'bg-[#800020]/5 text-[#800020] ring-[#800020]/15';
    default:
      return 'bg-neutral-100 text-neutral-700 ring-neutral-200';
  }
};

const paymentTone = (status: string) => {
  if (status === 'PAID') return 'text-emerald-700';
  if (status === 'AWAITING_REVIEW' || status === 'PENDING') return 'text-amber-700';
  if (status === 'FAILED' || status === 'REJECTED') return 'text-[#D94A65]';
  return 'text-neutral-600';
};

export default function AdminOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [targetStatus, setTargetStatus] = useState<OrderStatus>('PROCESSING');
  const [customerMessage, setCustomerMessage] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [verifyingManual, setVerifyingManual] = useState<'approve' | 'reject' | null>(null);

  const loadOrders = async () => {
    const token = getAdminAccessToken();
    if (!token) {
      setLoadingOrders(false);
      return;
    }
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (statusFilter) params.set('status', statusFilter);
    if (methodFilter) params.set('paymentMethod', methodFilter);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);

    try {
      const res = await apiFetch<{ orders: AdminOrder[] }>(
        `/api/admin/orders?${params.toString()}`,
        { token },
      );
      setOrders(res.orders);
      if (selected) {
        const updated = res.orders.find((o) => o.id === selected.id) || null;
        setSelected(updated);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load orders.', 'Orders');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, methodFilter, fromDate, toDate]);

  useEffect(() => {
    const token = getAdminAccessToken();
    if (!token) return;
    const es = new EventSource(`${API_URL}/api/events?token=${encodeURIComponent(token)}`);
    es.addEventListener('order.created', () => loadOrders());
    es.addEventListener('order.updated', () => loadOrders());
    return () => es.close();
  }, []);

  const selectOrder = (o: AdminOrder) => {
    setSelected(o);
    setInternalNotes(o.internalNotes || '');
    setCustomerMessage(o.customerNote || '');
    const allowed = ALLOWED_ORDER_TRANSITIONS[o.status] || [];
    setTargetStatus(allowed[0] || o.status);
    setFeedback(null);
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const token = getAdminAccessToken();
    if (!token) return;

    let confirmSensitiveAction = false;
    if (isSensitiveOrderTransition(selected.status, targetStatus)) {
      const ok = window.confirm(
        `Confirm sensitive action: change order ${selected.orderRef} from ${selected.status} to ${targetStatus}?`,
      );
      if (!ok) return;
      confirmSensitiveAction = true;
    }

    let overrideUnpaidGuard = false;
    if (
      (targetStatus === 'PROCESSING' || targetStatus === 'COMPLETED') &&
      selected.paymentStatus !== 'PAID'
    ) {
      const ok = window.confirm(
        `Warning: Order ${selected.orderRef} payment is ${selected.paymentStatus}. Authorize audited unpaid override?`,
      );
      if (!ok) return;
      overrideUnpaidGuard = true;
    }

    try {
      setUpdatingStatus(true);
      await apiFetch(`/api/admin/orders/${selected.id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          status: targetStatus,
          customerMessage,
          internalNotes,
          confirmSensitiveAction,
          overrideUnpaidGuard,
        }),
      });
      setFeedback(`Order ${selected.orderRef} updated to ${targetStatus}.`);
      toast.success(`Order ${selected.orderRef} updated to ${targetStatus}.`, 'Order updated');
      await loadOrders();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update status';
      setFeedback(message);
      toast.error(message, 'Update failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleVerifyManual = async (approve: boolean) => {
    if (!selected) return;
    const token = getAdminAccessToken();
    if (!token) return;
    if (!approve && !window.confirm('Reject this manual payment submission?')) return;

    try {
      setVerifyingManual(approve ? 'approve' : 'reject');
      await apiFetch(`/api/admin/orders/${selected.id}/verify-manual-payment`, {
        method: 'POST',
        token,
        body: JSON.stringify({ approve, note: internalNotes }),
      });
      const message = approve ? 'Manual payment approved (PAID).' : 'Manual payment rejected.';
      setFeedback(message);
      if (approve) toast.success(`Manual payment approved for ${selected.orderRef}.`, 'Payment approved');
      else toast.info(`Manual payment rejected for ${selected.orderRef}.`, 'Payment rejected');
      await loadOrders();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to verify manual payment';
      setFeedback(message);
      toast.error(message, 'Verification failed');
    } finally {
      setVerifyingManual(null);
    }
  };

  return (
    <AdminShell title="Orders & Manual Fulfillment">
      <div className="space-y-4 sm:space-y-5">
        {/* Filters */}
        <div className="card p-4 sm:p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Order queue</p>
              <p className="mt-1 text-sm text-neutral-600">Search, filter, and review payment proofs quickly on any device.</p>
            </div>
            <p className="text-xs text-neutral-500">{orders.length} order{orders.length === 1 ? '' : 's'} shown</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[
              { label: 'All Orders', value: '' },
              { label: 'Pending Payment', value: 'PENDING_PAYMENT' },
              { label: 'Paid (Ready)', value: 'PAID' },
              { label: 'Processing', value: 'PROCESSING' },
              { label: 'Completed', value: 'COMPLETED' },
              { label: 'Cancelled', value: 'CANCELLED' },
            ].map((chip) => {
              const active = statusFilter === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setStatusFilter(chip.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#800020] text-white shadow-sm'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-12">
            <div className="sm:col-span-2 xl:col-span-4">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Search</label>
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ref, name, or email..."
                className="field w-full text-sm"
              />
            </div>
            <div className="xl:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="field w-full bg-white text-sm font-semibold"
              >
                <option value="">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="xl:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Payment</label>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="field w-full bg-white text-sm font-semibold"
              >
                <option value="">All Methods</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="xl:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">From</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="field w-full text-sm"
              />
            </div>
            <div className="xl:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">To</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="field w-full text-sm"
              />
            </div>
            <div className="sm:col-span-2 xl:col-span-12">
              <button
                type="button"
                onClick={loadOrders}
                className="btn-primary mt-1 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold sm:w-auto"
              >
                {loadingOrders ? (
                  <span className="inline-flex items-center gap-1">Loading<span className="loading-dots" aria-hidden="true" /></span>
                ) : (
                  'Search Orders'
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-12 xl:gap-6">
          {/* Orders List */}
          <div className="space-y-3 xl:col-span-5">
            {loadingOrders ? (
              <div className="card p-4 sm:p-5">
                <ListSkeleton rows={5} />
              </div>
            ) : orders.length === 0 ? (
              <div className="card border-dashed p-8 text-center text-sm text-neutral-500">
                No orders match your filters.
              </div>
            ) : (
              orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => selectOrder(o)}
                  className={`card w-full p-4 text-left transition sm:p-5 ${
                    selected?.id === o.id
                      ? 'border-[#800020] ring-2 ring-[#800020]/20'
                      : 'hover:border-[#800020]/40 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-sm font-extrabold text-[#800020]">
                        {o.orderRef}
                      </span>
                      <span className="mt-1 block truncate text-sm font-medium text-[#101010]">{o.customerName}</span>
                    </div>
                    <span
                      key={o.status}
                      className={`status-pop shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusTone(o.status)}`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {selected?.id === o.id ? <span className="status-pulse-dot h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" /> : null}
                        {o.status.replace('_', ' ')}
                      </span>
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
                    <span className="font-medium">{o.paymentMethod}</span>
                    <span className="text-neutral-300">•</span>
                    <span className={`font-semibold ${paymentTone(o.paymentStatus)}`}>{o.paymentStatus}</span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-3 border-t border-neutral-100 pt-3">
                    <span className="text-[11px] leading-relaxed text-neutral-500">{formatManilaDateTime(o.createdAt)}</span>
                    <span className="text-base font-extrabold text-[#101010]">
                      {formatPhpFromCentavos(o.totalCentavos)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Selected Order Detail & Fulfillment */}
          <div className="xl:col-span-7">
            {!selected ? (
              <div className="card border-dashed p-8 text-center sm:p-10">
                <p className="text-sm font-semibold text-neutral-700">No order selected</p>
                <p className="mt-1 text-sm text-neutral-500">Select an order to inspect submitted fields, verify payment proof, and fulfill.</p>
              </div>
            ) : (
              <div className="card space-y-5 p-4 sm:p-6">
                <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-[#101010]">
                        {selected.orderRef}
                      </h2>
                      <span
                      key={selected.status}
                      className={`status-pop rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusTone(selected.status)}`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span className="status-pulse-dot h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
                        {selected.status.replace('_', ' ')}
                      </span>
                    </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-neutral-800">{selected.customerName}</p>
                    <p className="mt-0.5 break-words text-xs text-neutral-500">
                      {selected.customerEmail}
                      {selected.customerPhone ? ` • ${selected.customerPhone}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-neutral-400">{formatManilaDateTime(selected.createdAt)}</p>
                  </div>
                  <div className="rounded-xl bg-[#800020]/5 px-4 py-3 sm:text-right">
                    <div className="text-xl font-extrabold text-[#800020]">
                      {formatPhpFromCentavos(selected.totalCentavos)}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-neutral-600">
                      {selected.paymentMethod} • <span className={paymentTone(selected.paymentStatus)}>{selected.paymentStatus}</span>
                    </div>
                  </div>
                </div>

                {feedback && (
                  <div className="rounded-xl border border-[#800020]/15 bg-[#800020]/5 p-3 text-sm font-semibold text-[#800020]">
                    {feedback}
                  </div>
                )}

                {/* Items */}
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                    Ordered Items
                  </h3>
                  <div className="mt-2 space-y-2">
                    {selected.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-1 rounded-xl bg-neutral-50 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="text-neutral-800">
                          <strong className="text-[#101010]">{item.productNameSnapshot}</strong>
                          <span className="text-neutral-500"> — {item.variationNameSnapshot}</span>
                          <span className="ml-1 font-semibold text-neutral-700">× {item.quantity}</span>
                        </span>
                        <span className="font-bold text-[#101010]">
                          {formatPhpFromCentavos(item.subtotalCentavos)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Customer Submitted Dynamic Fields */}
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                    Customer-Submitted Fields
                  </h3>
                  <div className="mt-2 space-y-2 rounded-xl border border-neutral-200 bg-white p-3 sm:p-4">
                    {selected.fieldValues.length === 0 ? (
                      <span className="text-sm text-neutral-500">No custom fields.</span>
                    ) : (
                      selected.fieldValues.map((fv) => (
                        <div key={fv.id} className="flex flex-col gap-0.5 border-b border-neutral-100 pb-2 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500 sm:pt-0.5">{fv.label}</span>
                          <span className="break-words text-sm font-semibold text-[#101010] sm:text-right">{fv.value}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Payment Proof & Screenshot (visible whenever uploaded) */}
                {(selected.payments[0]?.manualRef ||
                  selected.payments[0]?.manualProofUrl ||
                  selected.payments[0]?.status === 'AWAITING_REVIEW') && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm font-bold text-amber-950">
                        Payment Proof
                      </div>
                      <div className="text-xs font-semibold text-amber-800">
                        Ref: {selected.payments[0]?.manualRef || 'N/A'} · {selected.payments[0]?.status}
                      </div>
                    </div>
                    {selected.payments[0]?.manualProofUrl && (
                      <div className="mt-3">
                        <a
                          href={selected.payments[0].manualProofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-xl border border-amber-200 bg-white"
                        >
                          <img
                            src={selected.payments[0].manualProofUrl}
                            alt="Customer Payment Receipt"
                            className="mx-auto max-h-[420px] w-full object-contain"
                          />
                        </a>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <a
                            href={selected.payments[0].manualProofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100"
                          >
                            Open full size
                          </a>
                          <a
                            href={selected.payments[0].manualProofUrl}
                            download={`receipt-${selected.orderRef}.png`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#800020]/20 bg-[#800020]/5 px-4 py-2 text-sm font-semibold text-[#800020] hover:bg-[#800020]/10"
                          >
                            Download receipt
                          </a>
                        </div>
                        <p className="mt-2 text-[11px] text-amber-800/80">Tip: tap the image to view it clearly on mobile.</p>
                      </div>
                    )}
                    {selected.payments[0]?.status === 'AWAITING_REVIEW' && (
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyManual(true)}
                          disabled={verifyingManual !== null}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {verifyingManual === 'approve' ? (
                            <span className="inline-flex items-center gap-1">Approving<span className="loading-dots" aria-hidden="true" /></span>
                          ) : (
                            'Approve & Mark PAID'
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyManual(false)}
                          disabled={verifyingManual !== null}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#D94A65] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c13f58] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {verifyingManual === 'reject' ? (
                            <span className="inline-flex items-center gap-1">Rejecting<span className="loading-dots" aria-hidden="true" /></span>
                          ) : (
                            'Reject Payment'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Status Update Form */}
                <form onSubmit={handleStatusUpdate} className="space-y-4 border-t border-neutral-100 pt-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                      Update Order Status
                    </label>
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value as OrderStatus)}
                      className="field mt-1.5 w-full bg-white text-sm font-semibold"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-[11px] text-neutral-500">Sensitive or unpaid transitions may ask for confirmation.</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                      Customer-Visible Update
                    </label>
                    <input
                      type="text"
                      value={customerMessage}
                      onChange={(e) => setCustomerMessage(e.target.value)}
                      placeholder="e.g. Top-up completed! Thank you."
                      className="field mt-1.5 w-full text-sm"
                    />
                    <p className="mt-1.5 text-[11px] text-neutral-500">Shown on the tracking page and email.</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                      Internal Admin Notes
                    </label>
                    <textarea
                      rows={3}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Supplier ref, verification notes..."
                      className="field mt-1.5 w-full text-sm"
                    />
                    <p className="mt-1.5 text-[11px] text-neutral-500">Private. Never shown to the customer.</p>
                  </div>

                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="btn-primary inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {updatingStatus ? (
                      <span className="inline-flex items-center gap-1">Saving<span className="loading-dots" aria-hidden="true" /></span>
                    ) : (
                      'Save Order Update'
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
