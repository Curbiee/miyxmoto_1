'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { CategoryDTO, ProductDTO } from '@miyxmoto/shared';
import { apiFetch, API_URL } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';

interface StoreSettings {
  storeName?: string;
  tagline?: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks?: Record<string, string>;
  announcementText?: string | null;
  banners?: Array<{
    id: string;
    title: string;
    subtitle: string;
    ctaLabel?: string;
    ctaHref?: string;
  }>;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

export default function HomePage() {
  const [settings, setSettings] = useState<StoreSettings>({});
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [featured, setFeatured] = useState<ProductDTO[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [wakingApi, setWakingApi] = useState(false);

  const loadHomepage = async () => {
    setLoading(true);
    const slowTimer = setTimeout(() => setWakingApi(true), 2500);
    try {
      const [s, c, f, b] = await Promise.all([
        apiFetch<StoreSettings>('/api/store/settings').catch(() => ({} as StoreSettings)),
        apiFetch<{ categories: CategoryDTO[] }>('/api/store/categories').catch(() => ({
          categories: [],
        })),
        apiFetch<{ products: ProductDTO[] }>('/api/store/products?featured=true').catch(
          () => ({ products: [] }),
        ),
        apiFetch<{ products: ProductDTO[] }>('/api/store/products?sort=bestsellers').catch(
          () => ({ products: [] }),
        ),
      ]);
      setSettings(s);
      setCategories(c.categories || []);
      setFeatured(f.products || []);
      setBestSellers(b.products || []);
    } finally {
      clearTimeout(slowTimer);
      setWakingApi(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomepage();
    const es = new EventSource(`${API_URL}/api/events`);
    es.addEventListener('catalog.updated', () => loadHomepage());
    es.addEventListener('settings.updated', () => loadHomepage());
    return () => es.close();
  }, []);

  if (settings?.maintenanceMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#101010] px-6 text-center text-white">
        <img
          src="/logo.png"
          alt="MiyxMoto Shop"
          className="h-24 w-24 rounded-full border-2 border-[#D94A65] object-cover shadow-lg"
        />
        <h1 className="font-display mt-6 text-3xl font-extrabold">
          {settings.storeName || 'MiyxMoto Shop'}
        </h1>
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
        <section className="bg-maroon-gradient relative overflow-hidden text-white">
          <div className="bg-singer-grid absolute inset-0 opacity-60" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8 lg:py-20">
            <div className="md:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-pink-100 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#D94A65]" />
                {settings.tagline || 'Digital Essentials & Game Top-Ups'}
              </span>
              <h1 className="font-display mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.25rem]">
                Instant Top-Ups &amp; Digital Passes in{' '}
                <span className="text-[#ff8aa1]">Philippine Peso</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
                {settings.description ||
                  'Browse game top-ups, subscriptions, and digital essentials with dynamic checkout fields and verified GCash & MariBank QR Ph payments.'}
              </p>

              {/* Quick Search */}
              <form
                action="/products"
                method="GET"
                className="mt-7 flex max-w-lg overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl shadow-black/25"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3.5 text-neutral-500">
                  <Search className="h-4 w-4 shrink-0 text-[#800020]" />
                  <input
                    type="text"
                    name="q"
                    placeholder="Search Mobile Legends, Genshin, Roblox, Canva..."
                    className="w-full bg-transparent text-sm font-medium text-[#101010] outline-none placeholder:text-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary rounded-xl px-5 py-2.5 text-xs font-extrabold sm:text-sm"
                >
                  Search
                </button>
              </form>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="btn-accent inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold shadow-lg shadow-[#D94A65]/30"
                >
                  Browse All Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  Track My Order
                </Link>
              </div>
            </div>

            <div className="flex justify-center md:col-span-5">
              <div className="relative w-full max-w-sm rounded-[2rem] border border-white/15 bg-black/35 p-6 shadow-2xl backdrop-blur-md">
                <div className="absolute -inset-1 -z-10 rounded-[2.2rem] bg-gradient-to-tr from-[#D94A65]/30 to-[#800020]/30 blur-xl" />
                <img
                  src="/logo.png"
                  alt="MiyxMoto Shop Mascot"
                  className="mx-auto h-52 w-52 rounded-2xl object-contain sm:h-64 sm:w-64"
                />
                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-xl border border-white/10 bg-white/10 p-2.5">
                    <Zap className="mx-auto h-4 w-4 text-[#ff8aa1]" />
                    <span className="mt-1 block font-bold">Fast Delivery</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/10 p-2.5">
                    <ShieldCheck className="mx-auto h-4 w-4 text-[#ff8aa1]" />
                    <span className="mt-1 block font-bold">No Passwords</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/10 p-2.5">
                    <Sparkles className="mx-auto h-4 w-4 text-[#ff8aa1]" />
                    <span className="mt-1 block font-bold">GCash &amp; QR Ph</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {wakingApi && (
          <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              Waking up the store server (free-tier cold start takes ~20–40s)... products will appear automatically!
            </div>
          </div>
        )}

        {/* How It Works 4-Step Strip */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="grid gap-3 rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Choose Product',
                desc: 'Pick your game, pass, or denomination in PHP.',
                icon: Sparkles,
              },
              {
                step: '02',
                title: 'Enter Game ID',
                desc: 'Only required fields appear — never passwords.',
                icon: UserCheck,
              },
              {
                step: '03',
                title: 'Pay & Upload Proof',
                desc: 'Scan seller GCash / MariBank QR & attach receipt.',
                icon: CreditCard,
              },
              {
                step: '04',
                title: 'Verified Delivery',
                desc: 'Track live progress & leave a verified review.',
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex items-start gap-3.5 rounded-2xl p-2.5 transition hover:bg-neutral-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#800020]/10 text-[#800020]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#D94A65]">
                      Step {item.step}
                    </span>
                    <h2 className="text-sm font-extrabold text-[#101010]">{item.title}</h2>
                    <p className="mt-0.5 text-xs text-neutral-500">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Promotional Banners */}
        {Array.isArray(settings.banners) && settings.banners.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
            <div className="grid gap-4 md:grid-cols-2">
              {settings.banners.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#800020]/15 bg-gradient-to-br from-white to-pink-50/40 p-6 shadow-sm"
                >
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#800020]">
                      {b.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-neutral-600">{b.subtitle}</p>
                  </div>
                  {b.ctaHref && (
                    <Link
                      href={b.ctaHref}
                      className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#800020]"
                    >
                      {b.ctaLabel || 'Explore'} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Popular Categories */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#800020]">
                Browse by Game &amp; Service
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-extrabold text-[#101010]">
                Popular Categories
              </h2>
            </div>
            <Link
              href="/categories"
              className="text-sm font-bold text-[#800020] hover:underline"
            >
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100"
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?category=${cat.slug}`}
                  className="group rounded-2xl border border-neutral-200/90 bg-white p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#800020] hover:shadow-md"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-[#800020]/10 font-display text-base font-extrabold text-[#800020] transition group-hover:bg-[#800020] group-hover:text-white">
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      cat.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#101010]">{cat.name}</h3>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {cat._count?.products ?? 0} items
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Products */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#800020]">
                Handpicked Favorites
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-extrabold text-[#101010]">
                Featured Products
              </h2>
            </div>
            <Link
              href="/products"
              className="text-sm font-bold text-[#800020] hover:underline"
            >
              See Full Catalog →
            </Link>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-3xl border border-neutral-200 bg-neutral-100"
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Best Sellers */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#D94A65]">
                Customer Favorites
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-extrabold text-[#101010]">
                Best Sellers
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.slice(0, 4).map((product) => (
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
