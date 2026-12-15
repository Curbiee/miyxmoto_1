import React from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { formatPhpFromCentavos, ProductDTO } from '@miyxmoto/shared';

export function ProductCard({ product }: { product: ProductDTO }) {
  const minPrice =
    product.variations.length > 0
      ? Math.min(...product.variations.map((v) => v.priceCentavos))
      : product.basePriceCentavos;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="product-card group flex min-h-[260px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1.5 hover:border-[#800020]/40 hover:shadow-[0_16px_32px_rgba(128,0,32,0.12)] active:scale-[0.99] dark:border-[#3a242b] dark:bg-[#1b1115] dark:hover:border-[#D94A65]/40 dark:hover:shadow-[0_18px_36px_rgba(0,0,0,0.35)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#4A0018] via-[#800020] to-[#101010]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
              {product.category?.name || 'Digital Product'}
            </span>
            <span className="mt-2 text-lg font-extrabold text-white">
              {product.name}
            </span>
          </div>
        )}
        {!product.isAvailable && (
          <span className="absolute right-3 top-3 rounded-full bg-[#101010]/90 px-2.5 py-1 text-xs font-semibold text-white">
            Out of Stock
          </span>
        )}
        {product.isFeatured && product.isAvailable && (
          <span className="absolute left-3 top-3 rounded-full bg-[#D94A65] px-2.5 py-1 text-[11px] font-bold text-white shadow ring-1 ring-white/30">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between border-t border-[#800020]/10 p-4 sm:p-5 dark:border-[#D94A65]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#800020] dark:text-[#F1A7B6]">
            {product.category?.name}
          </p>
          <h3 className="mt-1 line-clamp-2 text-base font-bold text-[#101010] group-hover:text-[#800020] dark:text-[#f7f2f3] dark:group-hover:text-[#F1A7B6]">
            {product.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            {product.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 dark:border-white/10">
          <div>
            <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">Starts at</span>
            <span className="text-base font-extrabold text-[#101010] dark:text-[#f7f2f3]">
              {formatPhpFromCentavos(minPrice)}
            </span>
          </div>
          {product.averageRating ? (
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{product.averageRating}</span>
            </div>
          ) : (
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:bg-[#800020]/20 dark:text-[#F1A7B6]">
              {product.variations.length} options
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
