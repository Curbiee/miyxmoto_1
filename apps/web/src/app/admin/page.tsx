'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  PackagePlus,
  Settings,
  ShoppingCart,
} from 'lucide-react';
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

const STATUS_BADGE: Record<string, string> = {
  PENDING_PAYMENT: 'bg-amber-50 text-amber-800 border-amber-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PROCESSING: 'bg-blue-50 text-blue-800 border-blue-200',
  COMPLETED: 'bg-[#800020]/10 text-[#800020] border-[#800020]/20',
  CANCELLED: 'bg-red-50 text-[#D94A65] border-red-200',
  EXPIRED: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  REFUNDED: 'bg-purple-50 text-purple-800 border-purple-200',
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
        <div className="h-48 animate-pulse rounded-3xl bg-neutral-200" />
      ) : (
        <div className="space-y-6">
          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
            <div>
              <h2 className="font-display text-sm font-extrabold text-[#101010]">
                Quick Actions
              </h2>
              <p className="text-xs text-neutral-500">
                Jump directly to daily store management tasks
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/admin/orders"
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Order Queue ({data.counts.paid + data.counts.pendingPayment})
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-[#101010] hover:bg-neutral-50"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add / Edit Products
              </Link>
              <Link
                href="/admin/settings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-[#101010] hover:bg-neutral-50"
              >
                <Settings className="h-3.5 w-3.5" />
                GCash &amp; MariBank QR
              </Link>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Total Sales (PHP)
                </span>
                <span className="rounded-xl bg-[#800020]/10 p-2 text-[#800020]">
                  <DollarSign className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-extrabold text-[#800020]">
                {formatPhpFromCentavos(data.totalSalesCentavos)}
              </div>
              <span className="mt-1 block text-xs font-medium text-neutral-500">
                Today: {formatPhpFromCentavos(data.todaySalesCentavos)}
              </span>
            </div>

            <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Total Orders
                </span>
                <span className="rounded-xl bg-neutral-100 p-2 text-[#101010]">
                  <ShoppingCart className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-extrabold text-[#101010]">
                {data.counts.totalOrders}
              </div>
              <span className="mt-1 block text-xs font-medium text-neutral-500">
                Pending Payment: {data.counts.pendingPayment}
              </span>
            </div>

            <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Needs Fulfillment
                </span>
                <span className="rounded-xl bg-pink-50 p-2 text-[#D94A65]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-extrabold text-[#D94A65]">
                {data.counts.paid + data.counts.processing}
              </div>
              <span className="mt-1 block text-xs font-medium text-neutral-500">
                Paid: {data.counts.paid} • Processing: {data.counts.processing}
              </span>
            </div>

            <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Completed
                </span>
                <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-extrabold text-emerald-700">
                {data.counts.completed}
              </div>
              <span className="mt-1 block text-xs font-medium text-neutral-500">
                Cancelled: {data.counts.cancelled} • Reviews: {data.pendingReviews}
              </span>
            </div>
          </div>

          {/* Sales Analytics (Last 7 Days Manila Time) */}
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-[#101010]">
                7-Day Sales Analytics (Asia/Manila)
              </h2>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-bold text-neutral-600">
                PHP Revenue
              </span>
            </div>
            <div className="mt-6 flex h-44 items-end gap-3">
              {data.salesChart.map((day) => {
                const pct = Math.max(8, Math.round((day.salesCentavos / maxChart) * 100));
                return (
                  <div key={day.date} className="group flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-bold text-neutral-600">
                      {day.salesCentavos > 0
                        ? formatPhpFromCentavos(day.salesCentavos)
                        : '₱0'}
                    </span>
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-[#800020] to-[#D94A65] transition-all group-hover:opacity-85"
                    />
                    <span className="text-[10px] font-semibold text-neutral-500">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-[#101010]">
                Recent Transactions
              </h2>
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#800020] hover:underline"
              >
                Manage All Orders <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                    <th className="py-2.5 pr-4">Ref</th>
                    <th className="py-2.5 pr-4">Customer</th>
                    <th className="py-2.5 pr-4">Total</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                      <td className="py-3 pr-4 font-extrabold text-[#800020]">
                        <Link href="/admin/orders" className="hover:underline">
                          {o.orderRef}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 font-medium">{o.customerName}</td>
                      <td className="py-3 pr-4 font-bold">
                        {formatPhpFromCentavos(o.totalCentavos)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            STATUS_BADGE[o.status] || 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-neutral-500">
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
