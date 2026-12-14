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
        <div className="h-48 animate-pulse rounded-2xl bg-neutral-200" />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-neutral-500">
                Total Sales (PHP)
              </span>
              <div className="mt-2 text-2xl font-extrabold text-[#800020]">
                {formatPhpFromCentavos(data.totalSalesCentavos)}
              </div>
              <span className="mt-1 block text-xs text-neutral-500">
                Today: {formatPhpFromCentavos(data.todaySalesCentavos)}
              </span>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-neutral-500">
                Total Orders
              </span>
              <div className="mt-2 text-2xl font-extrabold text-[#101010]">
                {data.counts.totalOrders}
              </div>
              <span className="mt-1 block text-xs text-neutral-500">
                Pending Payment: {data.counts.pendingPayment}
              </span>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-neutral-500">
                Needs Fulfillment
              </span>
              <div className="mt-2 text-2xl font-extrabold text-[#D94A65]">
                {data.counts.paid + data.counts.processing}
              </div>
              <span className="mt-1 block text-xs text-neutral-500">
                Paid: {data.counts.paid} • Processing: {data.counts.processing}
              </span>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-neutral-500">
                Completed / Cancelled
              </span>
              <div className="mt-2 text-2xl font-extrabold text-emerald-700">
                {data.counts.completed}
              </div>
              <span className="mt-1 block text-xs text-neutral-500">
                Cancelled: {data.counts.cancelled} • Pending Reviews: {data.pendingReviews}
              </span>
            </div>
          </div>

          {/* Sales Analytics (Last 7 Days Manila Time) */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-[#101010]">
              7-Day Sales Analytics (Asia/Manila)
            </h2>
            <div className="mt-6 flex h-44 items-end gap-3">
              {data.salesChart.map((day) => {
                const pct = Math.max(6, Math.round((day.salesCentavos / maxChart) * 100));
                return (
                  <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-bold text-neutral-600">
                      {day.salesCentavos > 0
                        ? formatPhpFromCentavos(day.salesCentavos)
                        : '₱0'}
                    </span>
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-12 rounded-t-xl bg-[#800020] transition-all"
                    />
                    <span className="text-[10px] font-medium text-neutral-500">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#101010]">
                Recent Transactions
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-bold text-[#800020] hover:underline"
              >
                Manage All Orders →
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
                    <tr key={o.id} className="border-b border-neutral-100">
                      <td className="py-3 pr-4 font-bold text-[#800020]">{o.orderRef}</td>
                      <td className="py-3 pr-4">{o.customerName}</td>
                      <td className="py-3 pr-4 font-bold">
                        {formatPhpFromCentavos(o.totalCentavos)}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-bold">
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
