import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Sparkles, Zap, Search } from 'lucide-react';
import { CategoryDTO, ProductDTO } from '@miyxmoto/shared';
import { API_URL } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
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
    <div className="flex min-h-screen flex-col">
      <Navbar
        storeName={settings.storeName}
        announcementText={settings.announcementText}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-maroon-gradient text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:px-8 lg:py-16">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-pink-100">
                <Sparkles className="h-3.5 w-3.5 text-[#D94A65]" />
                {settings.tagline || 'Digital Essentials & Game Top-Ups'}
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                Fast, Verified Top-Ups &amp; Digital Passes in PHP
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
                {settings.description ||
                  'Browse game top-ups, subscriptions, and digital essentials with dynamic checkout fields and verified GCash & QR Ph payments.'}
              </p>

              {/* Quick Search */}
              <form
                action="/products"
                method="GET"
                className="mt-6 flex max-w-md overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg"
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
                  className="rounded-xl bg-[#800020] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4A0018] sm:text-sm"
                >
                  Search
                </button>
              </form>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D94A65] px-5 py-3 text-sm font-bold text-white shadow transition hover:bg-[#b93650]"
                >
                  Browse All Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Track My Order
                </Link>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="relative rounded-3xl border border-white/15 bg-black/30 p-6 backdrop-blur-sm">
                <img
                  src="/logo.png"
                  alt="MiyxMoto Shop Mascot"
                  className="h-56 w-56 rounded-2xl object-contain sm:h-72 sm:w-72"
                />
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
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
          <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
            <div className="grid gap-4 md:grid-cols-2">
              {settings.banners.map(
                (b: { id: string; title: string; subtitle: string; ctaLabel?: string; ctaHref?: string }) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#800020]/20 bg-white p-6 shadow-sm"
                  >
                    <div>
                      <h2 className="text-lg font-extrabold text-[#800020]">{b.title}</h2>
                      <p className="mt-1 text-sm text-neutral-600">{b.subtitle}</p>
                    </div>
                    {b.ctaHref && (
                      <Link
                        href={b.ctaHref}
                        className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#101010] hover:text-[#800020]"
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
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-[#101010]">
                Popular Categories
              </h2>
              <p className="text-sm text-neutral-600">
                Database-driven digital categories
              </p>
            </div>
            <Link
              href="/categories"
              className="text-sm font-bold text-[#800020] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {(categories as CategoryDTO[]).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group rounded-2xl border border-neutral-200 bg-white p-4 text-center shadow-sm transition hover:border-[#800020] hover:shadow"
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
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-[#101010]">
                Featured Products
              </h2>
              <p className="text-sm text-neutral-600">
                Curated top-ups &amp; digital passes
              </p>
            </div>
            <Link
              href="/products"
              className="text-sm font-bold text-[#800020] hover:underline"
            >
              See Catalog →
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(featured as ProductDTO[]).slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Best Sellers */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-[#101010]">Best Sellers</h2>
              <p className="text-sm text-neutral-600">
                Most popular among MiyxMoto customers
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(bestSellers as ProductDTO[]).slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>

      <Footer
        storeName={settings.storeName}
        description={settings.description}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone}
        socialLinks={settings.socialLinks}
      />
    </div>
  );
}
