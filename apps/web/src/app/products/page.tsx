'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, PackageSearch } from 'lucide-react';
import { CategoryDTO, ProductDTO } from '@miyxmoto/shared';
import { apiFetch, API_URL } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/Skeleton';

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';
  const initialSort = searchParams.get('sort') || 'featured';

  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCatalog = async (query: string, cat: string, sortBy: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (cat) params.set('category', cat);
      if (sortBy) params.set('sort', sortBy);

      const [catsRes, prodsRes] = await Promise.all([
        apiFetch<{ categories: CategoryDTO[] }>('/api/store/categories'),
        apiFetch<{ products: ProductDTO[] }>(`/api/store/products?${params.toString()}`),
      ]);
      setCategories(catsRes.categories);
      setProducts(prodsRes.products);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog(q, category, sort);
  }, [category, sort]);

  // Real-time catalog synchronization via SSE
  useEffect(() => {
    const es = new EventSource(`${API_URL}/api/events`);
    es.addEventListener('catalog.updated', () => {
      loadCatalog(q, category, sort);
    });
    return () => es.close();
  }, [q, category, sort]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    router.replace(`/products?${params.toString()}`);
    loadCatalog(q, category, sort);
  };

  return (
    <PageShell title="Shop" headerProps={{}} footerProps={{}} mainClassName="sm:pt-8">
      <div className="maroon-ink relative -mx-4 -mt-6 overflow-hidden border-b border-[#2a000d] px-4 py-10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 lg:py-14">
        <div aria-hidden="true" className="maroon-grid pointer-events-none absolute inset-0 opacity-50" />
        <div data-reveal className="relative mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span aria-hidden="true" className="rule-draw mb-5 block h-0.5 w-12 bg-[#f1a7b6]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">Catalog</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Browse the catalog
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#f4dfe4] sm:text-base">
              Game credits, passes, and digital goods. Pick a product, enter the details needed, and check out.
            </p>
          </div>

          <form onSubmit={handleSearch} className="w-full max-w-md">
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f1c9d3]">
              Search
            </label>
            <div className="flex gap-2">
              <div className="maroon-paper flex min-h-11 flex-1 items-center gap-3 border border-[#e7d9dc] px-3">
                <Search className="h-4 w-4 shrink-0 text-[#800020]" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name"
                  className="w-full bg-transparent text-sm text-[#2a000d] outline-none placeholder:text-[#9b7d85]"
                />
              </div>
              <button
                type="submit"
                className="min-h-11 bg-[#f7f2f3] px-5 text-sm font-semibold text-[#4A0018] transition hover:bg-white"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="sticky top-0 z-10 -mx-4 border-b-2 border-[#800020] bg-[var(--bg)] px-4 py-4 dark:border-[#d94a65] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              Category
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setCategory('')}
                className={`min-h-10 shrink-0 border px-4 text-sm font-medium transition-colors ${
                  category === ''
                    ? 'border-[#800020] bg-[#800020] text-white'
                    : 'border-neutral-300 bg-transparent text-neutral-700 hover:border-[#800020] hover:text-[#800020] dark:border-[#4a2f36] dark:text-neutral-200 dark:hover:border-[#d94a65] dark:hover:text-[#f1a7b6]'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.slug)}
                  className={`min-h-10 shrink-0 border px-4 text-sm font-medium transition-colors ${
                    category === c.slug
                      ? 'border-[#800020] bg-[#800020] text-white'
                      : 'border-neutral-300 bg-transparent text-neutral-700 hover:border-[#800020] hover:text-[#800020] dark:border-[#4a2f36] dark:text-neutral-200 dark:hover:border-[#d94a65] dark:hover:text-[#f1a7b6]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {!loading && (
                <>
                  <span className="font-semibold text-[#101010] dark:text-[#f7f2f3]">{products.length}</span>{' '}
                  {products.length === 1 ? 'product' : 'products'}
                </>
              )}
            </p>
            <div className="flex items-center gap-2 border border-neutral-300 bg-white px-3 dark:border-[#4a2f36] dark:bg-[#1b1115]">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
              <label className="sr-only" htmlFor="sort-products">Sort products</label>
              <select
                id="sort-products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="min-h-10 bg-transparent pr-1 text-sm text-[#101010] outline-none dark:text-[#f7f2f3]"
              >
                <option value="featured">Featured</option>
                <option value="bestsellers">Best sellers</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading products">
          {Array.from({ length: 8 }).map((_, n) => (
            <ProductCardSkeleton key={n} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 border border-neutral-200 bg-white px-6 py-14 text-center dark:border-[#3a242b] dark:bg-[#1b1115]">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-neutral-200 text-neutral-500 dark:border-[#4a2f36] dark:text-neutral-400">
            <PackageSearch className="h-6 w-6" />
          </div>
          <p className="mt-5 text-lg font-semibold text-[#101010] dark:text-[#f7f2f3]">No products found</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            Try a different search or category.
          </p>
          <button
            type="button"
            onClick={() => { setQ(''); setCategory(''); setSort('featured'); router.replace('/products'); loadCatalog('', '', 'featured'); }}
            className="mt-6 inline-flex min-h-11 items-center justify-center border border-neutral-300 px-5 text-sm font-semibold text-[#101010] transition hover:border-[#800020] hover:text-[#800020] dark:border-[#4a2f36] dark:text-[#f7f2f3] dark:hover:border-[#d94a65] dark:hover:text-[#f1a7b6]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div
          data-reveal="stagger"
          style={{ '--reveal-delay': '80ms' } as React.CSSProperties}
          className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </PageShell>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-neutral-500">Loading catalog...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
