import React from 'react';
import Link from 'next/link';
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
      <h1 className="text-2xl font-extrabold text-[#101010] sm:text-3xl">All Categories</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Choose a category to explore available denominations and digital passes.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group flex min-h-[170px] flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-[#800020] hover:shadow-md sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#800020] text-lg font-extrabold text-white">
                    {cat.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-700">
                    {cat._count?.products ?? 0} products
                  </span>
                </div>
                <h2 className="mt-4 text-xl font-bold text-[#101010] group-hover:text-[#800020]">
                  {cat.name}
                </h2>
                <p className="mt-2 text-sm text-neutral-600">
                  {cat.description || 'Browse available digital items in this category.'}
                </p>
              </div>
              <span className="mt-5 inline-flex min-h-11 items-center text-sm font-bold text-[#800020]">
                Explore {cat.name} →
              </span>
            </Link>
          ))}
        </div>
    </PageShell>
  );
}
