import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CategoryDTO } from '@miyxmoto/shared';
import { API_URL } from '@/lib/api';
import { PageShell } from '@/components/PageShell';

async function getCategories() {
  try {
    const res = await fetch(`${API_URL}/api/store/categories`, { cache: 'no-store' });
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
      <div className="border-b border-neutral-200 pb-6 dark:border-[#3a242b] sm:pb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Categories</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-5xl">
              Pick a game
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 sm:text-base">
              Browse by category to find the right credits, passes, or subscriptions.
            </p>
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">{categories.length}</span>{' '}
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
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const count = cat._count?.products ?? 0;
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group block"
              >
                <div className="aspect-[4/3] overflow-hidden border border-neutral-200 bg-[#efe8e6] transition-colors duration-200 group-hover:border-[#800020]/45 dark:border-[#3a242b] dark:bg-[#241418] dark:group-hover:border-[#d94a65]/45">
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
                <div className="mt-4 flex items-start justify-between gap-4">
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
                <div className="mt-4 flex items-center gap-2 border-t border-neutral-200 pt-3 text-sm font-semibold text-[#800020] dark:border-[#3a242b] dark:text-[#f1a7b6]">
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
