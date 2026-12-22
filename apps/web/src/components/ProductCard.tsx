import React from 'react';
import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';
import { formatPhpFromCentavos, ProductDTO } from '@miyxmoto/shared';

export function ProductCard({ product }: { product: ProductDTO }) {
  const minPrice =
    product.variations.length > 0
      ? Math.min(...product.variations.map((v) => v.priceCentavos))
      : product.basePriceCentavos;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#800020]/50 hover:shadow-xl hover:shadow-[#800020]/5"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-maroon-gradient">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="bg-singer-grid flex h-full w-full flex-col items-center justify-center p-5 text-center">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pink-100 backdrop-blur-xs">
              {product.category?.name || 'Digital Product'}
            </span>
            <span className="font-display mt-2.5 line-clamp-2 text-lg font-extrabold text-white">
              {product.name}
            </span>
          </div>
        )}
        {!product.isAvailable && (
          <span className="absolute right-3 top-3 rounded-full bg-[#101010]/90 px-3 py-1 text-[11px] font-bold text-white shadow">
            Out of Stock
          </span>
        )}
        {product.isFeatured && product.isAvailable && (
          <span className="absolute left-3 top-3 rounded-full bg-[#D94A65] px-3 py-1 text-[11px] font-extrabold text-white shadow-md">
            ★ Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#800020]">
              {product.category?.name}
            </p>
            {product.averageRating ? (
              <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span>{product.averageRating}</span>
              </div>
            ) : null}
          </div>

          <h3 className="font-display mt-1.5 line-clamp-2 text-base font-extrabold text-[#101010] transition-colors group-hover:text-[#800020]">
            {product.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-600">
            {product.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3.5">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Starts at
            </span>
            <span className="font-display text-lg font-extrabold text-[#101010]">
              {formatPhpFromCentavos(minPrice)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#800020]/10 px-3 py-1.5 text-xs font-bold text-[#800020] transition group-hover:bg-[#800020] group-hover:text-white">
            Order <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
