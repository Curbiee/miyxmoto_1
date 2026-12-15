'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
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
          <div className="card p-8 text-center sm:p-12">
            <h1 className="text-xl font-bold">Product not found</h1>
            <Link href="/products" className="mt-4 inline-block text-sm font-bold text-[#800020]">
              ← Back to Catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-5 text-[11px] text-neutral-500 sm:text-xs">
              <Link href="/" className="hover:text-[#800020]">
                Home
              </Link>{' '}
              /{' '}
              <Link
                href={`/products?category=${product.category?.slug || ''}`}
                className="hover:text-[#800020]"
              >
                {product.category?.name}
              </Link>{' '}
              / <span className="font-semibold text-[#101010]">{product.name}</span>
            </div>

            <div className="grid gap-6 sm:gap-8 lg:grid-cols-12">
              {/* Left: Image & Info */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-gradient-to-br from-[#4A0018] via-[#800020] to-[#101010] shadow-sm sm:rounded-3xl">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square flex-col items-center justify-center p-8 text-center text-white">
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                        {product.category?.name}
                      </span>
                      <h2 className="mt-3 text-2xl font-extrabold">{product.name}</h2>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-[11px] sm:gap-3 sm:text-xs">
                  <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-3 sm:p-3.5">
                    <ShieldCheck className="h-4 w-4 text-[#800020]" />
                    <span className="font-semibold">No Password Required</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-3 sm:p-3.5">
                    <Zap className="h-4 w-4 text-[#800020]" />
                    <span className="font-semibold">Manual Fast Fulfillment</span>
                  </div>
                </div>
              </div>

              {/* Right: Variations & Dynamic Checkout Fields */}
              <div className="space-y-6 lg:col-span-7">
                <div className="card p-5 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#800020]/10 px-3 py-1 text-xs font-bold text-[#800020]">
                      {product.category?.name}
                    </span>
                    {product.averageRating && (
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {product.averageRating} ({product.approvedReviewsCount} reviews)
                      </div>
                    )}
                  </div>

                  <h1 className="mt-3 text-2xl font-extrabold text-[#101010] sm:text-3xl">
                    {product.name}
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                    {product.description}
                  </p>

                  {/* Variations */}
                  <div className="mt-6">
                    <h2 className="text-sm font-bold text-[#101010]">
                      1. Select Variation / Denomination
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {product.variations.map((v) => {
                        const selected = v.id === selectedVariationId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!v.isAvailable}
                            onClick={() => setSelectedVariationId(v.id)}
                            className={`flex min-h-14 items-center justify-between gap-2 rounded-2xl border p-3 text-left transition sm:p-3.5 ${
                              !v.isAvailable
                                ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 opacity-50'
                                : selected
                                  ? 'border-[#800020] bg-[#800020]/5 ring-2 ring-[#800020]/20'
                                  : 'border-neutral-200 bg-white hover:border-[#800020]/50'
                            }`}
                          >
                            <span className="text-xs font-bold text-[#101010] sm:text-sm">
                              {v.name}
                            </span>
                            <span className="shrink-0 text-sm font-extrabold text-[#800020] sm:text-base">
                              {formatPhpFromCentavos(v.priceCentavos)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Checkout Fields */}
                  <div className="mt-6 border-t border-neutral-100 pt-6">
                    <h2 className="mb-3 text-sm font-bold text-[#101010]">
                      2. Required Account / Delivery Information
                    </h2>
                    <DynamicFieldsRenderer
                      fields={applicableFields}
                      values={fieldValues}
                      onChange={handleFieldChange}
                      errors={fieldErrors}
                    />
                  </div>

                  {/* Quantity & Actions */}
                  <div className="mt-6 flex flex-col gap-3 border-t border-neutral-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-neutral-700">Qty:</span>
                      <div className="flex items-center rounded-xl border border-neutral-300">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="min-h-11 min-w-11 text-base font-bold hover:bg-neutral-100"
                        >
                          -
                        </button>
                        <span className="min-w-10 px-2 text-center text-sm font-bold">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                          className="min-h-11 min-w-11 text-base font-bold hover:bg-neutral-100"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-neutral-500">Subtotal</span>
                      <span className="text-xl font-extrabold text-[#101010]">
                        {selectedVariation
                          ? formatPhpFromCentavos(selectedVariation.priceCentavos * quantity)
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {addedBanner && (
                    <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Added to your cart!
                      </span>
                      <Link href="/cart" className="inline-flex min-h-11 items-center underline">
                        View Cart →
                      </Link>
                    </div>
                  )}

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(false)}
                      className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#101010] bg-white px-5 py-3.5 text-sm font-bold text-[#101010] transition hover:bg-neutral-100 disabled:opacity-50 sm:text-base"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(true)}
                      className="btn-primary min-h-14 w-full rounded-2xl px-5 py-3.5 text-sm font-bold shadow disabled:opacity-50 sm:text-base"
                    >
                      Buy Now (Guest Checkout)
                    </button>
                  </div>
                </div>

                {/* Approved Reviews */}
                <div className="card p-5 sm:p-8">
                  <h2 className="text-base font-extrabold text-[#101010] sm:text-lg">
                    Verified Customer Reviews ({product.reviews?.length || 0})
                  </h2>
                  {!product.reviews || product.reviews.length === 0 ? (
                    <p className="mt-3 text-sm text-neutral-500">
                      No approved reviews yet. Complete an order to leave a review!
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {product.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl border border-neutral-100 bg-neutral-50 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#101010]">
                              {rev.customerName}
                            </span>
                            <div className="flex items-center gap-0.5 text-amber-500">
                              {Array.from({ length: rev.rating }).map((_, idx) => (
                                <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                              ))}
                            </div>
                          </div>
                          <p className="mt-2 text-sm text-neutral-700">{rev.comment}</p>
                          <p className="mt-1 text-[11px] text-neutral-400">
                            {formatManilaDateTime(rev.createdAt)}
                          </p>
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
