'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, Sparkles, Gamepad2, Zap, ShieldCheck, PackageSearch } from 'lucide-react';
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
      {/* Catalog hero */}
      <section className="store-hero -mx-4 -mt-6 mb-8 overflow-hidden rounded-b-[2rem] px-5 py-8 text-white sm:-mx-6 sm:px-8 sm:py-10 lg:-mx-8 lg:px-10">
        <div className="hero-aurora -left-10 top-0 h-44 w-44 bg-[#d94a65]/40" />
        <div className="hero-aurora -right-8 bottom-0 h-52 w-52 bg-[#800020]/60" />
        <div className="hero-scanline" style={{ animationDelay: '1.2s' }} />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] text-[#f1c9d2] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-[#f1a7b6]" />
              The Catalog
            </p>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              Top up. Gear up. <span className="text-[#f1a7b6]">Play on.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
              Browse game credits, passes, and digital essentials — verified, fast, and priced in PHP.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-neutral-200">
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Gamepad2 className="h-3.5 w-3.5 text-[#f1a7b6]" />
                </span>
                Top games
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Zap className="h-3.5 w-3.5 text-[#f1a7b6]" />
                </span>
                Fast fulfillment
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#f1a7b6]" />
                </span>
                Verified delivery
              </span>
            </div>
          </div>

          <form onSubmit={handleSearch} className="w-full max-w-md lg:pb-1">
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-300">
              Find a product
            </label>
            <div className="flex items-stretch gap-2">
              <div className="glass-panel flex min-h-12 flex-1 items-center gap-3 rounded-xl px-4">
                <Search className="h-4 w-4 shrink-0 text-[#f1a7b6]" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search games, passes, credits..."
                  className="w-full bg-transparent text-sm text-white placeholder:text-neutral-400 outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn-primary min-h-12 rounded-xl px-5 text-sm font-bold shadow-[0_10px_24px_rgba(128,0,32,0.45)]"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Filters */}
      <div className="sticky top-0 z-10 -mx-4 border-b border-neutral-200/80 bg-[var(--bg)]/95 px-4 py-4 backdrop-blur-md dark:border-white/10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              <span className="h-px w-4 bg-[#d94a65]" />
              Browse by game
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setCategory('')}
                className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-bold transition sm:text-sm ${
                  category === ''
                    ? 'bg-gradient-to-r from-[#800020] to-[#a0153a] text-white shadow-[0_8px_20px_rgba(128,0,32,0.35)] ring-1 ring-[#d94a65]/40'
                    : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-[#800020]/50 hover:text-[#800020] dark:bg-white/5 dark:text-neutral-200 dark:ring-white/10 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                All Games
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.slug)}
                  className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-bold transition sm:text-sm ${
                    category === c.slug
                      ? 'bg-gradient-to-r from-[#800020] to-[#a0153a] text-white shadow-[0_8px_20px_rgba(128,0,32,0.35)] ring-1 ring-[#d94a65]/40'
                      : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-[#800020]/50 hover:text-[#800020] dark:bg-white/5 dark:text-neutral-200 dark:ring-white/10 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              {!loading && (
                <>
                  <span className="text-[#800020] dark:text-[#f1a7b6]">{products.length}</span>{' '}
                  {products.length === 1 ? 'product' : 'products'}
                </>
              )}
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 dark:border-white/10 dark:bg-white/5">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#800020] dark:text-[#f1a7b6]" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="min-h-10 bg-transparent pr-1 text-sm font-semibold text-neutral-800 outline-none dark:text-neutral-100"
              >
                <option value="featured">Featured</option>
                <option value="bestsellers">Best Sellers</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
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
        <div className="mt-10 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[var(--bg-elev)]">
          <div className="h-1 w-full bg-gradient-to-r from-[#800020] via-[#d94a65] to-[#800020]" />
          <div className="px-6 py-14 text-center sm:px-10">
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#800020]/10 text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">
              <PackageSearch className="h-7 w-7" />
            </div>
            <p className="text-lg font-extrabold text-[#101010] dark:text-white">No products found</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
              Try a different search or pick another game category. New top-ups are added regularly.
            </p>
            <button
              type="button"
              onClick={() => { setQ(''); setCategory(''); setSort('featured'); router.replace('/products'); loadCatalog('', '', 'featured'); }}
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#800020]/25 px-5 text-sm font-bold text-[#800020] transition hover:bg-[#800020] hover:text-white dark:border-[#d94a65]/35 dark:text-[#f1a7b6] dark:hover:bg-[#800020] dark:hover:text-white"
            >
              Clear filters
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading catalog...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
