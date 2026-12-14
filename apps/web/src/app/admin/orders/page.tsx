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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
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

  const loadOrders = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (statusFilter) params.set('status', statusFilter);
    if (methodFilter) params.set('paymentMethod', methodFilter);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);

    const res = await apiFetch<{ orders: AdminOrder[] }>(
      `/api/admin/orders?${params.toString()}`,
      { token },
    );
    setOrders(res.orders);
    if (selected) {
      const updated = res.orders.find((o) => o.id === selected.id) || null;
      setSelected(updated);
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
      loadOrders();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleVerifyManual = async (approve: boolean) => {
    if (!selected) return;
    const token = getAdminAccessToken();
    if (!token) return;
    if (!approve && !window.confirm('Reject this manual payment submission?')) return;

    await apiFetch(`/api/admin/orders/${selected.id}/verify-manual-payment`, {
      method: 'POST',
      token,
      body: JSON.stringify({ approve, note: internalNotes }),
    });
    setFeedback(approve ? 'Manual payment approved (PAID).' : 'Manual payment rejected.');
    loadOrders();
  };

  return (
    <AdminShell title="Orders & Manual Fulfillment">
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ref, name, or email..."
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#800020]"
          />
          <button
            type="button"
            onClick={loadOrders}
            className="btn-primary rounded-xl px-4 py-2 text-xs font-bold"
          >
            Search
          </button>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Payment Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-xl border border-neutral-300 px-2.5 py-2 text-xs"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-xl border border-neutral-300 px-2.5 py-2 text-xs"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Orders List */}
          <div className="space-y-3 lg:col-span-6">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
                No orders match your filters.
              </div>
            ) : (
              orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => selectOrder(o)}
                  className={`w-full rounded-2xl border bg-white p-4 text-left shadow-sm transition ${
                    selected?.id === o.id
                      ? 'border-[#800020] ring-2 ring-[#800020]/20'
                      : 'border-neutral-200 hover:border-[#800020]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#800020]">
                      {o.orderRef}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-bold">
                      {o.status}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-neutral-600">
                    <span>
                      {o.customerName} ({o.paymentMethod})
                    </span>
                    <span className="font-bold text-[#101010]">
                      {formatPhpFromCentavos(o.totalCentavos)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-neutral-400">
                    <span>Payment: {o.paymentStatus}</span>
                    <span>{formatManilaDateTime(o.createdAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Selected Order Detail & Fulfillment */}
          <div className="lg:col-span-6">
            {!selected ? (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
                Select an order to inspect submitted product fields, verify payment, and fulfill.
              </div>
            ) : (
              <div className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#101010]">
                      {selected.orderRef}
                    </h2>
                    <p className="text-xs text-neutral-500">
                      {selected.customerName} • {selected.customerEmail}{' '}
                      {selected.customerPhone ? `• ${selected.customerPhone}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-extrabold text-[#800020]">
                      {formatPhpFromCentavos(selected.totalCentavos)}
                    </div>
                    <div className="text-xs font-semibold text-neutral-500">
                      {selected.paymentMethod} • {selected.paymentStatus}
                    </div>
                  </div>
                </div>

                {feedback && (
                  <div className="rounded-xl bg-[#800020]/10 p-3 text-xs font-bold text-[#800020]">
                    {feedback}
                  </div>
                )}

                {/* Items */}
                <div>
                  <h3 className="text-xs font-bold uppercase text-neutral-500">
                    Ordered Items
                  </h3>
                  <div className="mt-2 space-y-2">
                    {selected.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between rounded-xl bg-neutral-50 p-3 text-sm"
                      >
                        <span>
                          <strong>{item.productNameSnapshot}</strong> —{' '}
                          {item.variationNameSnapshot} × {item.quantity}
                        </span>
                        <span className="font-bold">
                          {formatPhpFromCentavos(item.subtotalCentavos)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Customer Submitted Dynamic Fields */}
                <div>
                  <h3 className="text-xs font-bold uppercase text-neutral-500">
                    Customer-Submitted Product Fields
                  </h3>
                  <div className="mt-2 space-y-1.5 rounded-xl border border-neutral-200 p-3 text-sm">
                    {selected.fieldValues.length === 0 ? (
                      <span className="text-xs text-neutral-500">No custom fields.</span>
                    ) : (
                      selected.fieldValues.map((fv) => (
                        <div key={fv.id} className="flex justify-between gap-2">
                          <span className="font-semibold text-neutral-600">{fv.label}:</span>
                          <span className="font-bold text-[#101010]">{fv.value}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Payment Proof & Screenshot (visible whenever uploaded) */}
                {(selected.payments[0]?.manualRef ||
                  selected.payments[0]?.manualProofUrl ||
                  selected.payments[0]?.status === 'AWAITING_REVIEW') && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="text-xs font-bold text-amber-900">
                      Payment Proof • Ref: {selected.payments[0]?.manualRef || 'N/A'} (
                      {selected.payments[0]?.status})
                    </div>
                    {selected.payments[0]?.manualProofUrl && (
                      <div className="mt-3">
                        <img
                          src={selected.payments[0].manualProofUrl}
                          alt="Customer Payment Receipt"
                          className="max-h-64 rounded-lg border border-amber-300 bg-white object-contain"
                        />
                        <a
                          href={selected.payments[0].manualProofUrl}
                          download={`receipt-${selected.orderRef}.png`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-block text-[11px] font-semibold text-[#800020] underline"
                        >
                          Open / Download Receipt ↗
                        </a>
                      </div>
                    )}
                    {selected.payments[0]?.status === 'AWAITING_REVIEW' && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyManual(true)}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Approve &amp; Mark PAID
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyManual(false)}
                          className="rounded-lg bg-[#D94A65] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Status Update Form */}
                <form onSubmit={handleStatusUpdate} className="space-y-3 border-t border-neutral-100 pt-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-neutral-500">
                      Update Order Status
                    </label>
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value as OrderStatus)}
                      className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-neutral-500">
                      Customer-Visible Update (shown on tracking page &amp; email)
                    </label>
                    <input
                      type="text"
                      value={customerMessage}
                      onChange={(e) => setCustomerMessage(e.target.value)}
                      placeholder="e.g. Top-up completed! Thank you."
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-neutral-500">
                      Internal Admin Notes (private, never shown to customer)
                    </label>
                    <textarea
                      rows={2}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Supplier ref, verification notes..."
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-primary w-full rounded-xl py-2.5 text-sm font-bold"
                  >
                    Save Order Update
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
