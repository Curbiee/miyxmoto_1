import React from 'react';
import Link from 'next/link';
import { ArrowRight, Boxes, Flame, Gamepad2, Sparkles } from 'lucide-react';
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
      {/* Categories hero */}
      <section className="store-hero -mx-4 -mt-6 mb-8 overflow-hidden rounded-b-[2rem] px-5 py-8 text-white sm:-mx-6 sm:px-8 sm:py-10 lg:-mx-8 lg:px-10">
        <div className="hero-aurora -left-10 top-0 h-44 w-44 bg-[#d94a65]/40" />
        <div className="hero-aurora -bottom-6 right-10 h-52 w-52 bg-[#800020]/60" />
        <div className="hero-scanline" style={{ animationDelay: '0.8s' }} />
        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] text-[#f1c9d2] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-[#f1a7b6]" />
              Explore
            </p>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              Choose your <span className="text-[#f1a7b6]">game.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
              Pick a category to find the right denominations, passes, and top-ups — ready when you are.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="glass-panel inline-flex items-center gap-3 rounded-2xl px-4 py-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Gamepad2 className="h-5 w-5 text-[#f1a7b6]" />
              </span>
              <div>
                <p className="text-lg font-black leading-none text-white">{categories.length}</p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300">Categories</p>
              </div>
            </div>
            <div className="glass-panel inline-flex items-center gap-3 rounded-2xl px-4 py-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Flame className="h-5 w-5 text-[#f1a7b6]" />
              </span>
              <div>
                <p className="text-lg font-black leading-none text-white">Fast</p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300">Fulfillment</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category grid */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-[#800020] dark:text-[#f1a7b6]">All categories</p>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#101010] dark:text-white sm:text-2xl">
            Find your next top-up
          </h2>
        </div>
        <p className="hidden text-sm font-medium text-neutral-500 dark:text-neutral-400 sm:block">
          {categories.length} {categories.length === 1 ? 'category' : 'categories'} available
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="mt-8 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[var(--bg-elev)]">
          <div className="h-1 w-full bg-gradient-to-r from-[#800020] via-[#d94a65] to-[#800020]" />
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#800020]/10 text-[#800020] ring-1 ring-[#800020]/15 dark:bg-[#d94a65]/15 dark:text-[#f1a7b6] dark:ring-[#d94a65]/25">
              <Boxes className="h-7 w-7" />
            </div>
            <p className="text-lg font-extrabold text-[#101010] dark:text-white">No categories yet</p>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Check back soon — new games are on the way.</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {categories.map((cat) => {
            const count = cat._count?.products ?? 0;
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="game-tile group flex min-h-[210px] flex-col justify-between rounded-2xl border border-[#d94a65]/20 p-5 text-white shadow-[0_10px_28px_rgba(20,0,8,0.25)] sm:p-6"
              >
                {/* corner accent */}
                <span className="pointer-events-none absolute right-0 top-0 h-20 w-20 rounded-bl-[3rem] border-b border-l border-white/10 bg-white/[0.04]" />
                <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#f1a7b6]/10 blur-2xl transition-transform duration-300 group-hover:scale-150" />

                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-lg font-black tracking-tight text-white shadow-inner backdrop-blur-sm">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/20 px-3 py-1 text-[11px] font-bold text-neutral-100 backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#f1a7b6]" />
                      {count} {count === 1 ? 'product' : 'products'}
                    </span>
                  </div>
                  <h2 className="mt-5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                    {cat.name}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-200/90">
                    {cat.description || 'Browse available digital items in this category.'}
                  </p>
                </div>

                <div className="relative mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-300">
                    Browse catalog
                  </span>
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[#f7c8d3] transition-transform duration-200 group-hover:translate-x-1">
                    Explore
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
