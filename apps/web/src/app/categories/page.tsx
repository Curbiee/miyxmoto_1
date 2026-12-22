import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CategoryDTO } from '@miyxmoto/shared';
import { API_URL } from '@/lib/api';
import { PageShell } from '@/components/PageShell';

async function getCategories() {
  try {
    const res = await fetch(`${API_URL}/api/store/categories`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.categories || []) as CategoryDTO[];
  } catch {
    return [];
  }
}

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <PageShell title="Categories" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="maroon-ink relative -mx-4 -mt-6 overflow-hidden border-b border-[#2a000d] px-4 py-10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 lg:py-14">
        <div aria-hidden="true" className="maroon-grid pointer-events-none absolute inset-0 opacity-50" />
        <div data-reveal className="relative mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span aria-hidden="true" className="rule-draw mb-5 block h-0.5 w-12 bg-[#f1a7b6]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">Categories</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Pick a game
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#f4dfe4] sm:text-base">
              Browse by category to find the right credits, passes, or subscriptions.
            </p>
          </div>
          <p className="text-sm text-[#f1c9d3]">
            <span className="font-semibold text-white">{categories.length}</span>{' '}
            {categories.length === 1 ? 'category' : 'categories'}
          </p>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="mt-10 border border-neutral-200 bg-white px-6 py-14 text-center dark:border-[#3a242b] dark:bg-[#1b1115]">
          <p className="text-lg font-semibold text-[#101010] dark:text-[#f7f2f3]">No categories yet</p>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">Check back soon for new products.</p>
        </div>
      ) : (
        <div
          data-reveal="stagger"
          style={{ '--reveal-delay': '80ms' } as React.CSSProperties}
          className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
        >
          {categories.map((cat, index) => {
            const count = cat._count?.products ?? 0;
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group block border border-t-2 border-neutral-200 border-t-[#800020] bg-white transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#800020] dark:border-[#3a242b] dark:border-t-[#d94a65] dark:bg-[#1b1115] dark:hover:border-[#d94a65]"
              >
                <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5 dark:border-[#3a242b]">
                  <span className="font-mono text-[11px] font-medium text-[#800020] dark:text-[#f1a7b6]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="h-2 w-2 bg-[#800020] dark:bg-[#d94a65]" />
                </div>
                <div className="aspect-[4/3] overflow-hidden bg-[#efe8e6] dark:bg-[#241418]">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-end bg-[#4A0018] p-6">
                      <span className="font-serif text-5xl font-semibold tracking-tight text-[#f5e8ea]">
                        {cat.name.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-start justify-between gap-4 px-4 pt-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#101010] transition-colors group-hover:text-[#800020] dark:text-[#f7f2f3] dark:group-hover:text-[#f1a7b6]">
                      {cat.name}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {cat.description || 'Browse available digital items in this category.'}
                    </p>
                  </div>
                  <p className="shrink-0 pt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {count} {count === 1 ? 'product' : 'products'}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-neutral-200 px-4 pt-3 text-sm font-semibold text-[#800020] dark:border-[#3a242b] dark:text-[#f1a7b6]">
                  <span>Browse products</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
