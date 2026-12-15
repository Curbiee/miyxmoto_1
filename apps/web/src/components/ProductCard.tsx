import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sparkles, Star, Zap } from 'lucide-react';
import { formatPhpFromCentavos, ProductDTO } from '@miyxmoto/shared';

export function ProductCard({ product }: { product: ProductDTO }) {
  const minPrice =
    product.variations.length > 0
      ? Math.min(...product.variations.map((v) => v.priceCentavos))
      : product.basePriceCentavos;

  const monogram = product.name.slice(0, 2).toUpperCase();

  return (
    <Link
      href={`/products/${product.slug}`}
      className="premium-card product-card group relative flex min-h-[286px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-[#3a242b] dark:bg-[#1b1115]"
      aria-label={`View ${product.name}`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-maroon-gradient">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.07]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80 backdrop-blur">
              {product.category?.name || 'Digital Credits'}
            </span>
            <span className="text-3xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.35)]">
              {monogram}
            </span>
            <span className="line-clamp-1 text-xs font-semibold text-white/85">{product.name}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          {product.isFeatured && product.isAvailable ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D94A65] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow ring-1 ring-white/30">
              <Sparkles className="h-3 w-3" /> Featured
            </span>
          ) : (
            <span className="rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/90 backdrop-blur">
              {product.category?.name || 'Top-Up'}
            </span>
          )}
          {!product.isAvailable && (
            <span className="rounded-full bg-[#101010]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              Out of Stock
            </span>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
          <Zap className="h-3 w-3 text-[#F1A7B6]" /> Instant
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#800020] dark:text-[#F1A7B6]">
            {product.category?.name || 'Digital Credits'}
          </span>
          {product.averageRating ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.averageRating}
            </span>
          ) : null}
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug text-[#101010] transition-colors group-hover:text-[#800020] dark:text-[#f7f2f3] dark:group-hover:text-[#F1A7B6] sm:text-lg">
          {product.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
          {product.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-neutral-100 pt-3.5 dark:border-white/10">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Starts at
            </span>
            <span className="block text-lg font-black tracking-tight text-[#101010] dark:text-[#f7f2f3]">
              {formatPhpFromCentavos(minPrice)}
            </span>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#800020] text-white shadow-[0_8px_18px_rgba(128,0,32,0.32)] transition duration-300 group-hover:rotate-45 group-hover:bg-[#D94A65]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
