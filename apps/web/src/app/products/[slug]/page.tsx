'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check, CheckCircle2, Star } from 'lucide-react';
import {
  formatManilaDateTime,
  formatPhpFromCentavos,
  ProductDTO,
  validateDynamicFieldValues,
} from '@miyxmoto/shared';
import { apiFetch, API_URL } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { PageShell } from '@/components/PageShell';
import { DynamicFieldsRenderer } from '@/components/DynamicFieldsRenderer';
import { ProductCardSkeleton, Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

interface ProductDetailResponse {
  product: ProductDTO & {
    reviews: Array<{
      id: string;
      customerName: string;
      rating: number;
      comment: string;
      createdAt: string;
    }>;
  };
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const toast = useToast();

  const [product, setProduct] = useState<ProductDetailResponse['product'] | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [addedBanner, setAddedBanner] = useState(false);

  const loadProduct = async () => {
    try {
      const res = await apiFetch<ProductDetailResponse>(
        `/api/store/products/${params.slug}`,
      );
      setProduct(res.product);
      if (res.product.variations.length > 0 && !selectedVariationId) {
        const firstAvailable =
          res.product.variations.find((v) => v.isAvailable) ||
          res.product.variations[0];
        setSelectedVariationId(firstAvailable.id);
      }
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    const es = new EventSource(`${API_URL}/api/events`);
    es.addEventListener('catalog.updated', () => loadProduct());
    es.addEventListener('review.updated', () => loadProduct());
    return () => es.close();
  }, [params.slug]);

  const selectedVariation = useMemo(
    () => product?.variations.find((v) => v.id === selectedVariationId) || null,
    [product, selectedVariationId],
  );

  const applicableFields = useMemo(() => {
    if (!product) return [];
    return product.customFields.filter(
      (f) => f.isActive && (f.variationId === null || f.variationId === selectedVariationId),
    );
  }, [product, selectedVariationId]);

  const handleFieldChange = (key: string, value: string) => {
    setFieldValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleAddToCart = (goToCheckout: boolean) => {
    if (!product || !selectedVariation) return;

    const errors = validateDynamicFieldValues(applicableFields, fieldValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error('Please complete the required product fields before continuing.');
      return;
    }

    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      productImage: product.imageUrl,
      variationId: selectedVariation.id,
      variationName: selectedVariation.name,
      unitPriceCentavos: selectedVariation.priceCentavos,
      quantity,
      fieldValues,
      customFields: applicableFields,
    });

    if (goToCheckout) {
      toast.success('Item ready for checkout.', 'Added to cart');
      router.push('/checkout');
    } else {
      setAddedBanner(true);
      setTimeout(() => setAddedBanner(false), 3000);
      toast.success(`${product.name} was added to your cart.`, 'Added to cart');
    }
  };

  return (
    <PageShell title="Product" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      {loading ? (
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-12" aria-label="Loading product">
            <div className="space-y-4 lg:col-span-5">
              <Skeleton className="aspect-square w-full rounded-2xl sm:rounded-3xl" />
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <Skeleton className="h-14 w-full rounded-2xl" />
                <Skeleton className="h-14 w-full rounded-2xl" />
              </div>
            </div>
            <div className="space-y-6 lg:col-span-7">
              <div className="card space-y-4 p-5 sm:p-8">
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-9 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-2xl" />
                  ))}
                </div>
                <Skeleton className="h-28 w-full rounded-2xl" />
              </div>
              <div className="hidden sm:block">
                <ProductCardSkeleton />
              </div>
            </div>
          </div>
        ) : !product ? (
          <div className="border border-neutral-200 bg-white p-8 text-center dark:border-[#3a242b] dark:bg-[#1b1115] sm:p-12">
            <h1 className="font-serif text-2xl font-semibold text-[#101010] dark:text-[#f7f2f3]">Product not found</h1>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">This product may be unavailable or the link may be incorrect.</p>
            <Link href="/products" className="mt-5 inline-flex items-center text-sm font-semibold text-[#800020] underline underline-offset-4 dark:text-[#f1a7b6]">
              Back to catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Link href="/" className="transition hover:text-[#800020] dark:hover:text-[#f1a7b6]">Home</Link>
              <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-600">/</span>
              <Link
                href={`/products?category=${product.category?.slug || ''}`}
                className="transition hover:text-[#800020] dark:hover:text-[#f1a7b6]"
              >
                {product.category?.name}
              </Link>
              <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-600">/</span>
              <span className="font-medium text-[#101010] dark:text-[#f7f2f3]">{product.name}</span>
            </div>

            <div data-reveal className="grid gap-6 sm:gap-8 lg:grid-cols-12">
              {/* Left: Image & Info */}
              <div className="lg:col-span-5">
                <span aria-hidden="true" className="rule-draw mb-4 block h-0.5 w-12 bg-[#800020] dark:bg-[#d94a65]" />
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-[#bdaeb2]">
                  Product preview
                </p>
                <div className="registration border border-neutral-200 bg-[#f3eeec] dark:border-[#3a242b] dark:bg-[#241418]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square flex-col items-start justify-end bg-[#4A0018] p-8 text-white sm:p-10">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e7c9d1]">
                        {product.category?.name}
                      </p>
                      <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                        {product.name}
                      </h2>
                      <div className="mt-6 h-px w-12 bg-[#d8a7b5]" />
                    </div>
                  )}
                </div>

                <div className="mt-5 border-t border-neutral-200 dark:border-[#3a242b]">
                  <p className="py-3 text-sm leading-relaxed text-neutral-700 dark:text-[#d6c7cb]">
                    <span className="font-medium text-[#101010] dark:text-[#f7f2f3]">Delivery details only.</span> We never ask for your password.
                  </p>
                  <p className="border-t border-neutral-200 py-3 text-sm leading-relaxed text-neutral-700 dark:border-[#3a242b] dark:text-[#d6c7cb]">
                    <span className="font-medium text-[#101010] dark:text-[#f7f2f3]">Order tracking.</span> You’ll get a reference after checkout.
                  </p>
                  <p className="border-t border-neutral-200 py-3 text-sm leading-relaxed text-neutral-700 dark:border-[#3a242b] dark:text-[#d6c7cb]">
                    <span className="font-medium text-[#101010] dark:text-[#f7f2f3]">Payment.</span> GCash or QR Ph.
                  </p>
                </div>
              </div>

              {/* Right: Variations & Dynamic Checkout Fields */}
              <div className="space-y-6 lg:col-span-7">
                <div className="overflow-hidden border border-neutral-200 bg-white dark:border-[#3a242b] dark:bg-[#1b1115]">
                  <div className="maroon-ink flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f1a7b6]">
                      {product.category?.name}
                    </p>
                    {product.averageRating && (
                      <div className="flex items-center gap-2 text-sm text-white">
                        <Star className="h-4 w-4 fill-[#f1a7b6] text-[#f1a7b6]" />
                        <span className="font-semibold">{product.averageRating}</span>
                        <span className="text-xs text-[#f1c9d3]">
                          {product.approvedReviewsCount} {product.approvedReviewsCount === 1 ? 'review' : 'reviews'}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-5 sm:p-8">
                    <h1 className="font-serif text-3xl font-semibold leading-[1.1] tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-5xl">
                      {product.name}
                    </h1>
                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-[#d6c7cb] sm:text-base">
                      {product.description}
                    </p>

                  <div className="mt-6 grid gap-px border border-neutral-200 bg-neutral-200 dark:border-[#3a242b] dark:bg-[#3a242b] sm:grid-cols-3">
                    {[
                      { label: 'Category', value: product.category?.name || 'Digital goods' },
                      { label: 'Options', value: `${product.variations.length} denominations` },
                      { label: 'Payments', value: 'GCash · QR Ph' },
                    ].map((detail) => (
                      <div key={detail.label} className="bg-white px-4 py-3 dark:bg-[#1b1115]">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-[#bdaeb2]">
                          {detail.label}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#101010] dark:text-[#f7f2f3]">
                          {detail.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Variations */}
                  <div className="mt-8 border-t border-neutral-200 pt-7 dark:border-[#3a242b]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-[#bdaeb2]">
                      1. Choose denomination
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {product.variations.map((v) => {
                        const selected = v.id === selectedVariationId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!v.isAvailable}
                            onClick={() => setSelectedVariationId(v.id)}
                            className={`flex min-h-[72px] items-start justify-between gap-3 border px-4 py-3 text-left transition-colors ${
                              !v.isAvailable
                                ? 'cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-[#3a242b] dark:bg-[#1a1215] dark:text-neutral-500'
                                : selected
                                  ? 'border-[#800020] bg-[#800020] text-white dark:border-[#d94a65] dark:bg-[#800020]'
                                  : 'border-neutral-300 bg-white text-[#101010] hover:border-[#800020] dark:border-[#4a2f36] dark:bg-[#1f1418] dark:text-[#f7f2f3] dark:hover:border-[#d94a65]'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className={`block text-sm font-semibold ${!v.isAvailable ? '' : selected ? 'text-white' : 'text-[#101010] dark:text-[#f7f2f3]'}`}>
                                {v.name}
                              </span>
                              <span className={`mt-1 block text-[11px] ${!v.isAvailable ? 'text-neutral-400 dark:text-neutral-500' : selected ? 'text-[#f3dbe1]' : 'text-neutral-500 dark:text-[#bdaeb2]'}`}>
                                {!v.isAvailable ? 'Unavailable' : 'Denomination'}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className={`text-sm font-semibold ${!v.isAvailable ? 'text-neutral-400 dark:text-neutral-500' : selected ? 'text-white' : 'text-[#800020] dark:text-[#f1a7b6]'}`}>
                                {formatPhpFromCentavos(v.priceCentavos)}
                              </span>
                              <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                selected ? 'border-white/60 bg-white/10 text-white' : 'border-neutral-300 text-transparent dark:border-[#5a3a42]'
                              }`}>
                                <Check className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Checkout Fields */}
                  <div className="mt-8 border-t border-neutral-200 pt-7 dark:border-[#3a242b]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-[#bdaeb2]">
                      2. Delivery details
                    </p>
                    <p className="mt-2 text-sm text-neutral-600 dark:text-[#d6c7cb]">
                      Enter the account or delivery information needed for this order.
                    </p>
                    <div className="mt-4">
                      <DynamicFieldsRenderer
                        fields={applicableFields}
                        values={fieldValues}
                        onChange={handleFieldChange}
                        errors={fieldErrors}
                      />
                    </div>
                  </div>

                  {/* Quantity & Actions */}
                  <div className="mt-7 border-t border-neutral-200 pt-6 dark:border-[#3a242b]">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-[#bdaeb2]">Quantity</span>
                        <div className="mt-2 inline-flex items-center rounded-xl border border-neutral-300 bg-white p-1 shadow-sm dark:border-[#4a2f36] dark:bg-[#160e11]">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-base font-bold text-[#101010] transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="min-w-12 px-2 text-center text-sm font-extrabold text-[#101010] dark:text-[#f7f2f3]">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-base font-bold text-[#101010] transition hover:bg-neutral-100 dark:text-[#f7f2f3] dark:hover:bg-white/10"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="block text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-[#bdaeb2]">Subtotal</span>
                        <span className="mt-1 block text-2xl font-extrabold tracking-tight text-[#101010] dark:text-[#f7f2f3]">
                          {selectedVariation
                            ? formatPhpFromCentavos(selectedVariation.priceCentavos * quantity)
                            : '—'}
                        </span>
                        <p className="mt-1 text-[11px] text-neutral-500 dark:text-[#bdaeb2]">Price updates instantly</p>
                      </div>
                    </div>
                  </div>

                  {addedBanner && (
                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Added to your cart!
                      </span>
                      <Link href="/cart" className="inline-flex min-h-11 items-center font-bold underline underline-offset-2">
                        View Cart &rarr;
                      </Link>
                    </div>
                  )}

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(false)}
                      className="flex min-h-12 w-full items-center justify-center border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-[#101010] transition hover:border-[#800020] hover:text-[#800020] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#4a2f36] dark:bg-[#1f1418] dark:text-[#f7f2f3] dark:hover:border-[#d94a65] dark:hover:text-[#f1a7b6]"
                    >
                      Add to cart
                    </button>
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(true)}
                      className="btn-primary flex min-h-12 w-full items-center justify-center px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Buy now
                    </button>
                  </div>

                  <div className="mt-4 border-l-2 border-[#800020] bg-[#f7f2f3] px-4 py-3 dark:border-[#d94a65] dark:bg-[#241418]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#800020] dark:text-[#f1a7b6]">
                      Before you buy
                    </p>
                    <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#4a3a3f] dark:text-[#d6c7cb]">
                      <li>Guest checkout — no account needed.</li>
                      <li>Digital goods are fulfilled manually after payment is confirmed.</li>
                      <li>Keep the order reference from checkout to track delivery.</li>
                    </ul>
                  </div>
                  </div>
                </div>

                {/* Approved Reviews */}
                <div
                  data-reveal
                  style={{ '--reveal-delay': '120ms' } as React.CSSProperties}
                  className="border border-t-2 border-neutral-200 border-t-[#800020] bg-white p-5 dark:border-[#3a242b] dark:border-t-[#d94a65] dark:bg-[#1b1115] sm:p-8"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
                    <div>
                      <p className="eyebrow">Reviews</p>
                      <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3]">
                        Customer feedback
                      </h2>
                    </div>
                    <p className="text-sm text-neutral-500 dark:text-[#bdaeb2]">
                      {product.reviews?.length || 0} {(product.reviews?.length || 0) === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                  {!product.reviews || product.reviews.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-medium text-[#101010] dark:text-[#f7f2f3]">No reviews yet.</p>
                      <p className="mt-2 text-sm text-neutral-500 dark:text-[#bdaeb2]">
                        Approved reviews from completed orders will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 dark:divide-[#3a242b]">
                      {product.reviews.map((rev) => (
                        <div key={rev.id} className="py-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#800020]/10 text-xs font-semibold text-[#800020] dark:bg-[#d94a65]/15 dark:text-[#f1a7b6]">
                                {rev.customerName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-[#101010] dark:text-[#f7f2f3]">{rev.customerName}</p>
                                <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#bdaeb2]">{formatManilaDateTime(rev.createdAt)}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 text-[#800020] dark:text-[#f1a7b6]" aria-label={`${rev.rating} out of 5 stars`}>
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <Star key={idx} className={`h-3.5 w-3.5 ${idx < rev.rating ? 'fill-current' : 'fill-transparent text-neutral-300 dark:text-neutral-600'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-[#d6c7cb]">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
    </PageShell>
  );
}
