'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal } from 'lucide-react';
import { CategoryDTO, ProductDTO } from '@miyxmoto/shared';
import { apiFetch, API_URL } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';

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
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-[#101010]">Product Catalog</h1>
            <p className="mt-1 text-sm text-neutral-600">
              Browse game top-ups, subscriptions, and digital essentials in PHP.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products..."
                className="w-44 text-sm outline-none sm:w-56"
              />
            </div>
            <button
              type="submit"
              className="btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                category === ''
                  ? 'bg-[#800020] text-white'
                  : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-[#800020]'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  category === c.slug
                    ? 'bg-[#800020] text-white'
                    : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-[#800020]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-neutral-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 outline-none"
            >
              <option value="featured">Featured</option>
              <option value="bestsellers">Best Sellers</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center">
            <p className="text-base font-bold text-[#101010]">No products found</p>
            <p className="mt-1 text-sm text-neutral-500">
              Try clearing your search or selecting another category.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading catalog...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
