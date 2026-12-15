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
  Lock,
  Sparkles,
  BadgeCheck,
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
              &larr; Back to Catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 sm:text-xs">
              <Link href="/" className="transition hover:text-[#800020]">
                Home
              </Link>
              <span className="text-neutral-300 dark:text-neutral-600">/</span>
              <Link
                href={`/products?category=${product.category?.slug || ''}`}
                className="transition hover:text-[#800020]"
              >
                {product.category?.name}
              </Link>
              <span className="text-neutral-300 dark:text-neutral-600">/</span>
              <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">{product.name}</span>
            </div>

            <div className="grid gap-6 sm:gap-8 lg:grid-cols-12">
              {/* Left: Image & Info */}
              <div className="lg:col-span-5">
                <div className="group relative overflow-hidden rounded-3xl border border-[#f1a7b6]/20 bg-[radial-gradient(circle_at_18%_15%,rgba(217,74,101,0.38),transparent_34%),linear-gradient(160deg,#2a000d_0%,#800020_48%,#120608_100%)] shadow-[0_24px_60px_rgba(74,0,24,0.32)]">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#d94a65]/30 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-[#f1a7b6]/20 blur-2xl" />
                  <div className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#f1a7b6]/35 bg-black/35 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.14em] text-[#fde7ec] backdrop-blur">
                    <BadgeCheck className="h-3.5 w-3.5 text-[#f1a7b6]" />
                    VERIFIED DIGITAL GOOD
                  </div>
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="relative flex aspect-square flex-col items-center justify-center p-8 text-center text-white">
                      <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:28px_28px]" />
                      <span className="relative rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur">
                        {product.category?.name}
                      </span>
                      <h2 className="relative mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{product.name}</h2>
                      <p className="relative mt-2 text-xs font-medium uppercase tracking-[0.2em] text-[#f1a7b6]">Instant top-up</p>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-[11px] sm:gap-3 sm:text-xs">
                  <div className="group flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-white/90 p-3.5 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-[#800020]/30 hover:shadow-md dark:border-white/10 dark:bg-white/[0.04]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#800020]/10 text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <span className="font-semibold leading-tight text-[#101010] dark:text-[#f7f2f3]">No Password Required</span>
                  </div>
                  <div className="group flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-white/90 p-3.5 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-[#800020]/30 hover:shadow-md dark:border-white/10 dark:bg-white/[0.04]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#800020]/10 text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">
                      <Zap className="h-4 w-4" />
                    </span>
                    <span className="font-semibold leading-tight text-[#101010] dark:text-[#f7f2f3]">Manual Fast Fulfillment</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                  <span className="live-dot !bg-emerald-400" />
                  <span className="font-semibold">Secure checkout</span>
                  <span className="text-emerald-700/80 dark:text-emerald-200/70">· Trusted by gamers nationwide</span>
                </div>
              </div>

              {/* Right: Variations & Dynamic Checkout Fields */}
              <div className="space-y-6 lg:col-span-7">
                <div className="card card-accent-top relative overflow-hidden p-5 sm:p-8 dark:bg-[#1b1115]">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#800020]/10 blur-3xl dark:bg-[#d94a65]/10" />
                  <div className="relative flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#800020]/15 bg-[#800020]/10 px-3 py-1 text-xs font-bold text-[#800020] dark:border-[#d94a65]/25 dark:bg-[#d94a65]/10 dark:text-[#f1a7b6]">
                        {product.category?.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                        <Sparkles className="h-3 w-3 text-[#d94a65]" />
                        Premium Top-Up
                      </span>
                    </div>
                    {product.averageRating && (
                      <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/20">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {product.averageRating} <span className="font-semibold text-amber-700/80 dark:text-amber-200/70">({product.approvedReviewsCount} reviews)</span>
                      </div>
                    )}
                  </div>

                  <p className="eyebrow relative mt-5">Secure game credits</p>
                  <h1 className="relative mt-2 text-2xl font-extrabold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
                    {product.name}
                  </h1>
                  <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-[#d6c7cb]">
                    {product.description}
                  </p>

                  {/* Variations */}
                  <div className="relative mt-8">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#800020]/10 px-2 text-[11px] font-extrabold tracking-wider text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">01</span>
                      <div>
                        <h2 className="text-sm font-extrabold text-[#101010] dark:text-[#f7f2f3] sm:text-base">
                          Choose your credits
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-[#bdaeb2]">Select a denomination pack to top up.</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {product.variations.map((v) => {
                        const selected = v.id === selectedVariationId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!v.isAvailable}
                            onClick={() => setSelectedVariationId(v.id)}
                            className={`group relative flex min-h-[68px] items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition duration-200 ${
                              !v.isAvailable
                                ? 'cursor-not-allowed border-neutral-200 bg-neutral-100/80 opacity-60 dark:border-[#3a242b] dark:bg-[#1a1215]'
                                : selected
                                  ? 'border-[#f1a7b6]/50 bg-gradient-to-br from-[#800020] via-[#8f0028] to-[#4A0018] text-white shadow-[0_14px_30px_rgba(128,0,32,0.35)] ring-1 ring-[#f1a7b6]/40'
                                  : 'border-neutral-200 bg-white hover:-translate-y-0.5 hover:border-[#800020]/40 hover:shadow-[0_10px_24px_rgba(80,0,24,0.10)] dark:border-[#3a242b] dark:bg-[#1f1418] dark:hover:border-[#d94a65]/45'
                            }`}
                          >
                            {selected && (
                              <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#f1a7b6]/20 blur-xl" />
                            )}
                            <div className="min-w-0">
                              <span className={`block text-sm font-bold ${selected ? 'text-white' : 'text-[#101010] dark:text-[#f7f2f3]'}`}>
                                {v.name}
                              </span>
                              <span className={`mt-0.5 block text-[11px] font-medium ${selected ? 'text-[#f7d7de]' : !v.isAvailable ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-500 dark:text-[#bdaeb2]'}`}>
                                {!v.isAvailable ? 'Unavailable' : selected ? 'Selected pack' : 'Game credit pack'}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className={`text-base font-extrabold ${selected ? 'text-white' : 'text-[#800020] dark:text-[#f1a7b6]'}`}>
                                {formatPhpFromCentavos(v.priceCentavos)}
                              </span>
                              <span className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                                selected
                                  ? 'border-[#f1a7b6]/60 bg-white/15 text-white'
                                  : 'border-neutral-300 bg-neutral-50 text-transparent dark:border-[#4a2f36] dark:bg-[#2a1a1f]'
                              }`}>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Checkout Fields */}
                  <div className="relative mt-8 border-t border-neutral-200/80 pt-7 dark:border-[#3a242b]">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#800020]/10 px-2 text-[11px] font-extrabold tracking-wider text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">02</span>
                      <div>
                        <h2 className="text-sm font-extrabold text-[#101010] dark:text-[#f7f2f3] sm:text-base">
                          Your delivery details
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-[#bdaeb2]">We only ask for what&apos;s needed to fulfill your top-up.</p>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-4 sm:p-5 dark:border-[#3a242b] dark:bg-[#160e11]">
                      <DynamicFieldsRenderer
                        fields={applicableFields}
                        values={fieldValues}
                        onChange={handleFieldChange}
                        errors={fieldErrors}
                      />
                    </div>
                  </div>

                  {/* Quantity & Actions */}
                  <div className="relative mt-6 rounded-2xl border border-neutral-200/80 bg-gradient-to-r from-neutral-50 to-white p-4 sm:p-5 dark:border-[#3a242b] dark:from-[#1a1215] dark:to-[#1f1418]">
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

                  <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(false)}
                      className="group flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-neutral-300 bg-white px-5 py-3.5 text-sm font-bold text-[#101010] shadow-sm transition hover:-translate-y-0.5 hover:border-[#800020]/35 hover:bg-neutral-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#4a2f36] dark:bg-[#1f1418] dark:text-[#f7f2f3] dark:hover:border-[#d94a65]/40 dark:hover:bg-[#2a1a1f] sm:text-base"
                    >
                      <ShoppingBag className="h-4 w-4 transition group-hover:scale-110" />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      disabled={!product.isAvailable || !selectedVariation?.isAvailable}
                      onClick={() => handleAddToCart(true)}
                      className="group relative flex min-h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#800020] via-[#9a1238] to-[#d94a65] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_14px_30px_rgba(128,0,32,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(128,0,32,0.45)] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                    >
                      <span className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_45%,transparent_65%)] opacity-0 transition duration-500 group-hover:translate-x-8 group-hover:opacity-100" />
                      <Zap className="relative h-4 w-4 fill-white/20" />
                      <span className="relative">Buy Now (Guest Checkout)</span>
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-neutral-500 dark:text-[#bdaeb2]">
                    <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-[#800020] dark:text-[#f1a7b6]" />Secure order handling</span>
                    <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#800020] dark:text-[#f1a7b6]" />No password required</span>
                    <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-[#800020] dark:text-[#f1a7b6]" />Fast manual fulfillment</span>
                  </div>
                </div>

                {/* Approved Reviews */}
                <div className="card overflow-hidden p-5 sm:p-8 dark:bg-[#1b1115]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Player feedback</p>
                      <h2 className="mt-2 text-base font-extrabold text-[#101010] dark:text-[#f7f2f3] sm:text-lg">
                        Verified Customer Reviews
                      </h2>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-[#bdaeb2]">Real orders from real customers.</p>
                    </div>
                    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-right dark:border-[#3a242b] dark:bg-[#160e11]">
                      <p className="text-lg font-extrabold leading-none text-[#101010] dark:text-[#f7f2f3]">{product.reviews?.length || 0}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-[#bdaeb2]">Reviews</p>
                    </div>
                  </div>
                  {!product.reviews || product.reviews.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 p-6 text-center dark:border-[#4a2f36] dark:bg-[#160e11]">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#800020]/10 text-[#800020] dark:bg-[#d94a65]/15 dark:text-[#f1a7b6]">
                        <Star className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-[#d6c7cb]">
                        No approved reviews yet.
                      </p>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-[#bdaeb2]">
                        Complete an order to be the first to leave a review.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      {product.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm transition hover:border-[#800020]/20 hover:shadow-md dark:border-[#3a242b] dark:bg-[#160e11] dark:hover:border-[#d94a65]/25"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#800020] to-[#d94a65] text-xs font-extrabold text-white shadow-sm">
                                {rev.customerName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="block text-sm font-bold text-[#101010] dark:text-[#f7f2f3]">
                                  {rev.customerName}
                                </span>
                                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  <BadgeCheck className="h-3 w-3" /> Verified purchase
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-1 text-amber-500 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:ring-amber-500/20">
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <Star key={idx} className={`h-3.5 w-3.5 ${idx < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-amber-200 dark:text-amber-900'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-[#d6c7cb]">{rev.comment}</p>
                          <p className="mt-2 text-[11px] text-neutral-400 dark:text-[#a58f95]">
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
