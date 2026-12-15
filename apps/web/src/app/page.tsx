import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Sparkles, Zap, Search } from 'lucide-react';
import { CategoryDTO, ProductDTO } from '@miyxmoto/shared';
import { API_URL } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { ProductCard } from '@/components/ProductCard';

async function getHomepageData() {
  try {
    const [settingsRes, categoriesRes, featuredRes, bestSellersRes] = await Promise.all([
      fetch(`${API_URL}/api/store/settings`, { cache: 'no-store' }),
      fetch(`${API_URL}/api/store/categories`, { cache: 'no-store' }),
      fetch(`${API_URL}/api/store/products?featured=true`, { cache: 'no-store' }),
      fetch(`${API_URL}/api/store/products?sort=bestsellers`, { cache: 'no-store' }),
    ]);

    const settings = settingsRes.ok ? await settingsRes.json() : {};
    const categories = categoriesRes.ok ? (await categoriesRes.json()).categories : [];
    const featured = featuredRes.ok ? (await featuredRes.json()).products : [];
    const bestSellers = bestSellersRes.ok ? (await bestSellersRes.json()).products : [];

    return { settings, categories, featured, bestSellers };
  } catch {
    return { settings: {}, categories: [], featured: [], bestSellers: [] };
  }
}

export default async function HomePage() {
  const { settings, categories, featured, bestSellers } = await getHomepageData();

  if (settings?.maintenanceMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#101010] px-6 text-center text-white">
        <img
          src="/logo.png"
          alt="MiyxMoto Shop"
          className="h-24 w-24 rounded-full border-2 border-[#D94A65] object-cover"
        />
        <h1 className="mt-6 text-3xl font-extrabold">{settings.storeName || 'MiyxMoto Shop'}</h1>
        <p className="mt-3 max-w-md text-neutral-300">
          {settings.maintenanceMessage || 'We are currently performing scheduled maintenance.'}
        </p>
      </div>
    );
  }

  return (
    <PageShell
      title="Home"
      headerProps={{
        storeName: settings.storeName,
        announcementText: settings.announcementText,
      }}
      footerProps={{
        storeName: settings.storeName,
        description: settings.description,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        socialLinks: settings.socialLinks,
      }}
      mainClassName="sm:pt-8"
    >
      {/* Hero Section */}
      <section className="-mx-4 -mt-6 bg-maroon-gradient text-white sm:-mx-6 lg:-mx-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="hero-orb animate-float -left-10 top-4 h-44 w-44 bg-[#D94A65]/25" />
          <div className="hero-orb animate-float anim-delay-2 bottom-0 right-[12%] h-52 w-52 bg-[#F1A7B6]/15" />
        </div>
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-12 md:grid-cols-2 lg:px-8 lg:py-16">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-pink-100 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#D94A65]" />
                {settings.tagline || 'Digital Essentials & Game Top-Ups'}
              </span>
              <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Fast, Verified <span className="text-[#f1a7b6]">Top-Ups</span> &amp; Digital Passes in PHP
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
                {settings.description ||
                  'Browse game top-ups, subscriptions, and digital essentials with dynamic checkout fields and verified GCash & QR Ph payments.'}
              </p>

              {/* Quick Search */}
              <form
                action="/products"
                method="GET"
                className="mt-6 flex max-w-md overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.22)] ring-1 ring-white/30"
              >
                <div className="flex flex-1 items-center gap-2 px-3 text-neutral-500">
                  <Search className="h-4 w-4 shrink-0" />
                  <input
                    type="text"
                    name="q"
                    placeholder="Search Mobile Legends, Genshin, Roblox..."
                    className="w-full bg-transparent text-sm text-[#101010] outline-none placeholder:text-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-11 rounded-xl bg-[#800020] px-4 text-sm font-bold text-white shadow-[0_6px_16px_rgba(128,0,32,0.35)] transition hover:-translate-y-0.5 hover:bg-[#4A0018]"
                >
                  Search
                </button>
              </form>

              <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
                <Link
                  href="/products"
                  className="animate-glow inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D94A65] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#b93650] sm:w-auto"
                >
                  Browse All Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/orders"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 sm:w-auto"
                >
                  Track My Order
                </Link>
              </div>
            </div>

            <div className="animate-fade-up anim-delay-2 flex justify-center">
              <div className="animate-float relative rounded-2xl border border-[#D94A65]/30 bg-black/30 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-sm sm:rounded-3xl sm:p-6">
                <img
                  src="/logo.png"
                  alt="MiyxMoto Shop Mascot"
                  className="mx-auto h-40 w-40 rounded-2xl object-contain sm:h-72 sm:w-72"
                />
                <div className="mt-4 grid grid-cols-3 gap-1.5 text-center text-[10px] sm:gap-2 sm:text-xs">
                  <div className="rounded-xl bg-white/10 p-2">
                    <Zap className="mx-auto h-4 w-4 text-[#D94A65]" />
                    <span className="mt-1 block font-semibold">Fast Delivery</span>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2">
                    <ShieldCheck className="mx-auto h-4 w-4 text-[#D94A65]" />
                    <span className="mt-1 block font-semibold">No Passwords</span>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2">
                    <Sparkles className="mx-auto h-4 w-4 text-[#D94A65]" />
                    <span className="mt-1 block font-semibold">GCash / QR Ph</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Promotional Banners */}
        {Array.isArray(settings.banners) && settings.banners.length > 0 && (
          <section className="pt-8 sm:pt-10">
            <div className="grid gap-4 md:grid-cols-2">
              {settings.banners.map(
                (b: { id: string; title: string; subtitle: string; ctaLabel?: string; ctaHref?: string }) => (
                  <div
                    key={b.id}
                    className="card-accent-top hover-lift flex flex-col justify-between rounded-2xl border border-[#800020]/20 bg-white p-6 shadow-sm"
                  >
                    <div>
                      <h2 className="text-lg font-extrabold text-[#800020]">{b.title}</h2>
                      <p className="mt-1 text-sm text-neutral-600">{b.subtitle}</p>
                    </div>
                    {b.ctaHref && (
                      <Link
                        href={b.ctaHref}
                        className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#101010] hover:text-[#800020]"
                      >
                        {b.ctaLabel || 'Explore'} <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                ),
              )}
            </div>
          </section>
        )}

        {/* Popular Categories */}
        <section className="pt-10 sm:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="section-heading">
              <p className="eyebrow mb-1">Browse by type</p>
              <h2 className="text-xl font-extrabold text-[#101010] sm:text-2xl">
                Popular Categories
              </h2>
              <p className="text-sm text-neutral-600">
                Database-driven digital categories
              </p>
            </div>
            <Link
              href="/categories"
              className="inline-flex min-h-11 items-center text-sm font-bold text-[#800020] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {(categories as CategoryDTO[]).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group hover-lift flex min-h-[110px] flex-col justify-center rounded-2xl border border-neutral-200 bg-white p-4 text-center shadow-sm"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#800020]/10 text-lg font-extrabold text-[#800020] group-hover:bg-[#800020] group-hover:text-white">
                  {cat.name.slice(0, 2).toUpperCase()}
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#101010]">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-neutral-500">
                  {cat._count?.products ?? 0} items
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="pt-10 sm:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="section-heading">
              <p className="eyebrow mb-1">Hand-picked</p>
              <h2 className="text-xl font-extrabold text-[#101010] sm:text-2xl">
                Featured Products
              </h2>
              <p className="text-sm text-neutral-600">
                Curated top-ups &amp; digital passes
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center text-sm font-bold text-[#800020] hover:underline"
            >
              See Catalog →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {(featured as ProductDTO[]).slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Best Sellers */}
        <section className="pt-10 sm:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="section-heading">
              <p className="eyebrow mb-1">Customer favorites</p>
              <h2 className="text-xl font-extrabold text-[#101010] sm:text-2xl">Best Sellers</h2>
              <p className="text-sm text-neutral-600">
                Most popular among MiyxMoto customers
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {(bestSellers as ProductDTO[]).slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
    </PageShell>
  );
}
