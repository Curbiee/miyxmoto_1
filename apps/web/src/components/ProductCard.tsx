import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { formatPhpFromCentavos, ProductDTO } from '@miyxmoto/shared';

export function ProductCard({ product }: { product: ProductDTO }) {
  const minPrice =
    product.variations.length > 0
      ? Math.min(...product.variations.map((v) => v.priceCentavos))
      : product.basePriceCentavos;

  const monogram = product.name.slice(0, 2).toUpperCase();
  const swatches = product.variations.slice(0, 3);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex min-h-[300px] flex-col overflow-hidden border border-t-2 border-neutral-200 border-t-[#800020] bg-white transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#800020] dark:border-[#3a242b] dark:border-t-[#d94a65] dark:bg-[#1b1115] dark:hover:border-[#d94a65]"
      aria-label={`View ${product.name}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe8e6] dark:bg-[#241418]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full items-end bg-[#4A0018] p-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e7c9d1]">
                {product.category?.name || 'Digital product'}
              </p>
              <p className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#f5e8ea]">
                {monogram}
              </p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
          {product.isFeatured && product.isAvailable && (
            <span className="bg-white/95 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#800020] dark:bg-[#1b1115]/95 dark:text-[#f1a7b6]">
              Featured
            </span>
          )}
          {!product.isAvailable && (
            <span className="bg-[#101010]/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              Out of stock
            </span>
          )}
        </div>

        <div className="hover-reveal">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f1c9d3]">
                {product.variations.length} {product.variations.length === 1 ? 'option' : 'options'}
              </p>
              <p className="mt-1 font-serif text-xl font-semibold leading-none text-white">{monogram}</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#f7f2f3] text-[#4A0018]">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#800020] dark:text-[#f1a7b6]">
            {product.category?.name || 'Digital product'}
          </p>
          {product.averageRating ? (
            <p className="shrink-0 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
              ★ {product.averageRating}
            </p>
          ) : null}
        </div>

        <h3 className="mt-2 line-clamp-2 font-serif text-xl font-semibold leading-snug tracking-tight text-[#101010] transition-colors group-hover:text-[#800020] dark:text-[#f7f2f3] dark:group-hover:text-[#f1a7b6]">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          {product.description}
        </p>

        {swatches.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {swatches.map((variation) => (
              <span
                key={variation.id}
                className="border border-neutral-200 bg-[#f7f2f3] px-2 py-1 text-[10px] font-semibold text-[#4a3a3f] dark:border-[#3a242b] dark:bg-[#241418] dark:text-[#d6c7cb]"
              >
                {variation.name}
              </span>
            ))}
            {product.variations.length > swatches.length && (
              <span className="border border-dashed border-neutral-300 px-2 py-1 text-[10px] font-medium text-neutral-500 dark:border-[#4a2f36] dark:text-[#bdaeb2]">
                +{product.variations.length - swatches.length}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-neutral-200 pt-4 dark:border-[#3a242b]">
          <div>
            <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-neutral-500 dark:text-[#bdaeb2]">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  product.isAvailable
                    ? 'bg-[#800020] dark:bg-[#d94a65]'
                    : 'bg-neutral-400 dark:bg-neutral-500'
                }`}
              />
              {product.isAvailable ? 'Ready to order' : 'Unavailable'}
            </span>
            <span className="mt-1 block text-[11px] uppercase tracking-[0.1em] text-neutral-500 dark:text-[#bdaeb2]">
              From
            </span>
            <span className="mt-0.5 block text-lg font-semibold tracking-tight text-[#4A0018] dark:text-[#f1a7b6]">
              {formatPhpFromCentavos(minPrice)}
            </span>
          </div>
          <span className="flex h-8 w-8 items-center justify-center bg-[#800020] text-white transition-transform duration-200 group-hover:translate-x-1 group-hover:scale-105 dark:bg-[#d94a65] dark:text-[#1b1115]">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
