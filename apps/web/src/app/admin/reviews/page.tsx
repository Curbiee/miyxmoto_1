'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { formatManilaDateTime, ReviewStatus } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';

interface AdminReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
  product: { name: string };
  order: { orderRef: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);

  const loadReviews = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    const res = await apiFetch<{ reviews: AdminReview[] }>('/api/admin/reviews', {
      token,
    });
    setReviews(res.reviews);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const updateStatus = async (id: string, status: ReviewStatus) => {
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    });
    loadReviews();
  };

  return (
    <AdminShell title="Review Moderation">
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-[#101010]">
                    {rev.customerName}
                  </span>
                  <span className="text-xs text-neutral-500">
                    ({rev.order.orderRef} • {rev.product.name})
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      rev.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : rev.status === 'HIDDEN'
                          ? 'bg-neutral-200 text-neutral-600'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {rev.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                </div>
                <p className="mt-2 text-sm text-neutral-700">{rev.comment}</p>
                <p className="mt-1 text-[11px] text-neutral-400">
                  {formatManilaDateTime(rev.createdAt)}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateStatus(rev.id, 'APPROVED')}
                  className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus(rev.id, 'HIDDEN')}
                  className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-bold"
                >
                  Hide
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </AdminShell>
  );
}
