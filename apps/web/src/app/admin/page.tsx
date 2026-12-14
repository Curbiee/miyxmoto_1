'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatManilaDateTime, formatPhpFromCentavos } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken, API_URL } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';

interface OverviewData {
  totalSalesCentavos: number;
  todaySalesCentavos: number;
  counts: {
    totalOrders: number;
    pendingPayment: number;
    paid: number;
    processing: number;
    completed: number;
    cancelled: number;
  };
  pendingReviews: number;
  salesChart: Array<{ date: string; salesCentavos: number }>;
  recentOrders: Array<{
    id: string;
    orderRef: string;
    customerName: string;
    totalCentavos: number;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    createdAt: string;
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

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  const loadOverview = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    const res = await apiFetch<OverviewData>('/api/admin/overview', { token });
    setData(res);
  };

  useEffect(() => {
    loadOverview();
    const token = getAdminAccessToken();
    if (!token) return;
    const es = new EventSource(`${API_URL}/api/events?token=${encodeURIComponent(token)}`);
    es.addEventListener('order.created', () => loadOverview());
    es.addEventListener('order.updated', () => loadOverview());
    return () => es.close();
  }, []);

  const maxChart = data
    ? Math.max(...data.salesChart.map((d) => d.salesCentavos), 100)
    : 100;

  return (
    <AdminShell title="Dashboard Overview">
      {!data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-neutral-200" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-neutral-200" />
          <div className="h-72 animate-pulse rounded-2xl bg-neutral-200" />
        </div>
      ) : (
        <div className="space-y-5 sm:space-y-6">
          <div className="rounded-2xl border border-[#800020]/10 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#800020]">
              Store pulse
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-[#101010] sm:text-xl">
              Today at a glance
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Monitor sales, fulfillment, and recent orders from one phone-friendly view.
            </p>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <div className="card p-4 sm:p-5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Total Sales (PHP)
              </span>
              <div className="mt-2 text-2xl font-extrabold leading-tight text-[#800020] sm:text-3xl">
                {formatPhpFromCentavos(data.totalSalesCentavos)}
              </div>
              <span className="mt-2 inline-flex rounded-full bg-[#800020]/5 px-2.5 py-1 text-[11px] font-semibold text-[#4A0018]">
                Today: {formatPhpFromCentavos(data.todaySalesCentavos)}
              </span>
            </div>

            <div className="card p-4 sm:p-5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Total Orders
              </span>
              <div className="mt-2 text-2xl font-extrabold leading-tight text-[#101010] sm:text-3xl">
                {data.counts.totalOrders}
              </div>
              <span className="mt-2 block text-xs leading-relaxed text-neutral-600">
                Pending payment:{' '}
                <span className="font-semibold text-[#800020]">{data.counts.pendingPayment}</span>
              </span>
            </div>

            <div className="card p-4 sm:p-5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Needs Fulfillment
              </span>
              <div className="mt-2 text-2xl font-extrabold leading-tight text-[#D94A65] sm:text-3xl">
                {data.counts.paid + data.counts.processing}
              </div>
              <span className="mt-2 block text-xs leading-relaxed text-neutral-600">
                Paid: <span className="font-semibold">{data.counts.paid}</span> · Processing:{' '}
                <span className="font-semibold">{data.counts.processing}</span>
              </span>
            </div>

            <div className="card p-4 sm:p-5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Completed / Cancelled
              </span>
              <div className="mt-2 text-2xl font-extrabold leading-tight text-emerald-700 sm:text-3xl">
                {data.counts.completed}
              </div>
              <span className="mt-2 block text-xs leading-relaxed text-neutral-600">
                Cancelled: <span className="font-semibold">{data.counts.cancelled}</span> · Pending reviews:{' '}
                <span className="font-semibold text-[#800020]">{data.pendingReviews}</span>
              </span>
            </div>
          </div>

          {/* Sales Analytics (Last 7 Days Manila Time) */}
          <div className="card p-4 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                  Analytics
                </p>
                <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
                  7-Day Sales (Asia/Manila)
                </h2>
              </div>
              <p className="text-xs text-neutral-500">Daily totals based on Manila time.</p>
            </div>
            <div className="mt-5 -mx-1 overflow-x-auto px-1 pb-1">
              <div className="flex h-48 min-w-[520px] items-end gap-2 sm:min-w-0 sm:gap-3">
                {data.salesChart.map((day) => {
                  const pct = Math.max(6, Math.round((day.salesCentavos / maxChart) * 100));
                  return (
                    <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                      <span className="text-center text-[10px] font-bold leading-tight text-neutral-600">
                        {day.salesCentavos > 0
                          ? formatPhpFromCentavos(day.salesCentavos)
                          : '₱0'}
                      </span>
                      <div className="flex h-32 w-full items-end justify-center rounded-t-xl bg-neutral-100/80 px-1 pt-1">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full max-w-12 rounded-t-lg bg-[#800020] shadow-sm transition-all"
                          aria-label={`${day.date} sales ${formatPhpFromCentavos(day.salesCentavos)}`}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-neutral-500">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="card p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                  Orders
                </p>
                <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
                  Recent Transactions
                </h2>
              </div>
              <Link
                href="/admin/orders"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#800020]/20 bg-[#800020]/5 px-4 py-2 text-sm font-bold text-[#800020] hover:bg-[#800020]/10 sm:w-auto"
              >
                Manage All Orders
              </Link>
            </div>

            {/* Mobile cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {data.recentOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-8 text-center text-sm text-neutral-500">
                  No recent orders yet.
                </div>
              ) : (
                data.recentOrders.map((o) => (
                  <div key={o.id} className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#800020]">{o.orderRef}</p>
                        <p className="mt-0.5 truncate text-sm font-medium text-[#101010]">{o.customerName}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusTone(o.status)}`}>
                        {o.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3 border-t border-neutral-200/80 pt-3">
                      <div className="text-xs text-neutral-500">
                        <p>{formatManilaDateTime(o.createdAt)}</p>
                        <p className="mt-0.5">{o.paymentMethod} · {o.paymentStatus}</p>
                      </div>
                      <p className="text-sm font-extrabold text-[#101010]">
                        {formatPhpFromCentavos(o.totalCentavos)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wide text-neutral-500">
                    <th className="py-3 pr-4 font-bold">Ref</th>
                    <th className="py-3 pr-4 font-bold">Customer</th>
                    <th className="py-3 pr-4 font-bold">Total</th>
                    <th className="py-3 pr-4 font-bold">Status</th>
                    <th className="py-3 font-bold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-neutral-100 align-top">
                      <td className="py-3.5 pr-4 font-bold text-[#800020]">{o.orderRef}</td>
                      <td className="py-3.5 pr-4 text-neutral-800">{o.customerName}</td>
                      <td className="py-3.5 pr-4 font-bold text-[#101010]">
                        {formatPhpFromCentavos(o.totalCentavos)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusTone(o.status)}`}>
                          {o.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 text-xs text-neutral-500">
                        {formatManilaDateTime(o.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
