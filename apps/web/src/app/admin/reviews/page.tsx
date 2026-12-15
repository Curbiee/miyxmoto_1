'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { formatManilaDateTime, ReviewStatus } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';
import { useToast } from '@/components/Toast';
import { ListSkeleton } from '@/components/Skeleton';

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

const statusTone = (status: ReviewStatus) => {
  if (status === 'APPROVED') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (status === 'HIDDEN') return 'bg-neutral-100 text-neutral-600 ring-neutral-200';
  return 'bg-amber-50 text-amber-800 ring-amber-200';
};

export default function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [actionKey, setActionKey] = useState<string | null>(null);

  const loadReviews = async () => {
    const token = getAdminAccessToken();
    if (!token) {
      setLoadingReviews(false);
      return;
    }
    try {
      const res = await apiFetch<{ reviews: AdminReview[] }>('/api/admin/reviews', {
        token,
      });
      setReviews(res.reviews);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load reviews.', 'Reviews');
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const updateStatus = async (id: string, status: ReviewStatus) => {
    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setActionKey(`${id}:${status}`);
      await apiFetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      toast.success(status === 'APPROVED' ? 'Review approved.' : 'Review hidden.', 'Review updated');
      await loadReviews();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update review.', 'Update failed');
    } finally {
      setActionKey(null);
    }
  };

  return (
    <AdminShell title="Review Moderation">
      <div className="space-y-4 sm:space-y-5">
        <div className="card p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Customer feedback</p>
          <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">Moderate reviews</h2>
          <p className="mt-1 text-sm text-neutral-600">Approve helpful reviews or hide ones that should not appear on the storefront.</p>
        </div>

        {loadingReviews ? (
          <div className="card p-4 sm:p-5">
            <ListSkeleton rows={4} />
          </div>
        ) : reviews.length === 0 ? (
          <div className="card border-dashed p-8 text-center text-sm text-neutral-500 sm:p-10">
            No customer reviews submitted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="card p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-[#101010]">
                        {rev.customerName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusTone(rev.status)}`}
                      >
                        {rev.status}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                      <span className="font-semibold text-neutral-700">{rev.product.name}</span>
                      <span className="text-neutral-300">•</span>
                      <span>Order {rev.order.orderRef}</span>
                      <span className="text-neutral-300">•</span>
                      <span>{formatManilaDateTime(rev.createdAt)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${idx < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-neutral-300'}`}
                        />
                      ))}
                      <span className="ml-2 text-xs font-semibold text-neutral-600">{rev.rating}/5</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-700">{rev.comment}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:w-[220px] lg:grid-cols-1">
                    <button
                      type="button"
                      onClick={() => updateStatus(rev.id, 'APPROVED')}
                      disabled={actionKey !== null}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionKey === `${rev.id}:APPROVED` ? (
                        <span className="inline-flex items-center gap-1">Approving<span className="loading-dots" aria-hidden="true" /></span>
                      ) : (
                        'Approve'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(rev.id, 'HIDDEN')}
                      disabled={actionKey !== null}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-bold text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionKey === `${rev.id}:HIDDEN` ? (
                        <span className="inline-flex items-center gap-1">Hiding<span className="loading-dots" aria-hidden="true" /></span>
                      ) : (
                        'Hide'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
