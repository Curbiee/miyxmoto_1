import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Flame,
  Gamepad2,
  Headphones,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Zap,
} from 'lucide-react';
import { CategoryDTO, formatPhpFromCentavos, ProductDTO } from '@miyxmoto/shared';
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

const TRUST_ITEMS = [
  { icon: ShieldCheck, title: 'Secure', subtitle: 'Verified payments' },
  { icon: Zap, title: 'Fast', subtitle: 'Manual fulfillment' },
  { icon: BadgeCheck, title: 'No Password', subtitle: 'Only what is needed' },
  { icon: Headphones, title: 'Anytime', subtitle: 'Order tracking 24/7' },
];

const STEPS = [
  {
    number: '01',
    title: 'Pick your credits',
    subtitle: 'Choose a game and the denomination you need.',
  },
  {
    number: '02',
    title: 'Fill in delivery details',
    subtitle: 'Add the account or player info required for that item.',
  },
  {
    number: '03',
    title: 'Pay & track',
    subtitle: 'Pay with GCash or QR Ph, then follow your order live.',
  },
];

export default async function HomePage() {
  const { settings, categories, featured, bestSellers } = await getHomepageData();

  if (settings?.maintenanceMode) {
    return (
      <div className="store-hero flex min-h-screen flex-col items-center justify-center px-6 text-center text-white">
        <div className="hero-aurora animate-float -left-20 top-10 h-72 w-72 bg-[#D94A65]/25" />
        <div className="glass-panel relative z-10 flex max-w-lg flex-col items-center rounded-3xl px-8 py-10">
          <img
            src="/logo.png"
            alt="MiyxMoto Shop"
            className="h-24 w-24 rounded-full border-2 border-[#D94A65] object-cover shadow-[0_0_0_6px_rgba(217,74,101,0.12)]"
          />
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-pink-100">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.18)]" /> Scheduled maintenance
          </span>
          <h1 className="mt-4 text-3xl font-black">
            {settings.storeName || 'MiyxMoto Shop'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/75">
            {settings.maintenanceMessage || 'We are currently performing scheduled maintenance.'}
          </p>
        </div>
      </div>
    );
  }

  const featuredList = featured as ProductDTO[];
  const featuredItem = featuredList[0];
  const featuredMin = featuredItem
    ? featuredItem.variations.length > 0
      ? Math.min(...featuredItem.variations.map((v) => v.priceCentavos))
      : featuredItem.basePriceCentavos
    : 0;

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
      {/* Cinematic hero */}
      <section className="store-hero -mx-4 -mt-6 text-white sm:-mx-6 lg:-mx-8">
        <div className="hero-aurora animate-float -left-20 top-6 h-64 w-64 bg-[#D94A65]/30" />
        <div className="hero-aurora animate-float anim-delay-2 -bottom-24 right-[6%] h-80 w-80 bg-[#4A0018]/70" />
        <div className="hero-scanline" />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="animate-fade-up lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-pink-100 backdrop-blur">
              <span className="live-dot" /> Official Top-Up Hub · Open 24/7
            </span>

            <h1 className="mt-5 text-3xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Level up your game.
              <span className="mt-1 block price-gradient">Top up in seconds.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {settings.description ||
                'Game credits, subscriptions, and digital essentials with verified GCash & QR Ph payments and real-time order tracking.'}
            </p>

            <form
              action="/products"
              method="GET"
              className="mt-7 flex w-full max-w-lg items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 p-1.5 shadow-[0_16px_36px_rgba(0,0,0,0.28)] backdrop-blur-xl"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 px-3 text-white/60">
                <Search className="h-4 w-4 shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search your game or product..."
                  className="w-full bg-transparent text-sm font-medium text-white outline-none placeholder:text-white/50"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D94A65] to-[#800020] px-4 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(128,0,32,0.45)] transition hover:-translate-y-0.5 hover:brightness-110 sm:px-5"
              >
                Search <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/products"
                className="animate-glow inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-extrabold text-[#800020] transition hover:-translate-y-0.5"
              >
                Browse All Credits <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/orders"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15"
              >
                Track My Order <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-semibold text-white/70 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#F1A7B6]" /> Verified payments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-[#F1A7B6]" /> Fast fulfillment
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#F1A7B6]" /> Trusted by players
              </span>
            </div>
          </div>

          <div className="animate-fade-up anim-delay-2 lg:col-span-5">
            {featuredItem ? (
              <div className="glass-panel relative rounded-3xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#F1A7B6]">
                    Featured drop
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white">
                    <span className="live-dot" /> LIVE
                  </span>
                </div>

                <div className="mt-4 overflow-hidden rounded-2xl bg-black/35 ring-1 ring-white/10">
                  {featuredItem.imageUrl ? (
                    <img
                      src={featuredItem.imageUrl}
                      alt={featuredItem.name}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] flex-col items-center justify-center bg-maroon-gradient text-center">
                      <span className="text-4xl font-black text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.4)]">
                        {featuredItem.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="mt-2 text-xs font-semibold text-white/75">
                        {featuredItem.category?.name || 'Digital Credits'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-white/55">
                      {featuredItem.category?.name || 'Digital Credits'}
                    </p>
                    <h2 className="mt-0.5 truncate text-lg font-extrabold">{featuredItem.name}</h2>
                  </div>
                  <span className="price-gradient shrink-0 text-xl font-black">
                    {formatPhpFromCentavos(featuredMin)}
                  </span>
                </div>

                <Link
                  href={`/products/${featuredItem.slug}`}
                  className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#800020] to-[#D94A65] text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(128,0,32,0.4)] transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Get This Top-Up <ArrowRight className="h-4 w-4" />
                </Link>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center text-[10px] font-semibold text-white/70">
                  <span className="inline-flex flex-col items-center gap-1">
                    <Gamepad2 className="h-4 w-4 text-[#F1A7B6]" /> Easy setup
                  </span>
                  <span className="inline-flex flex-col items-center gap-1">
                    <Star className="h-4 w-4 text-[#F1A7B6]" /> Top rated
                  </span>
                  <span className="inline-flex flex-col items-center gap-1">
                    <Sparkles className="h-4 w-4 text-[#F1A7B6]" /> Instant after pay
                  </span>
                </div>
              </div>
            ) : (
              <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-10 text-center">
                <img
                  src="/logo.png"
                  alt="MiyxMoto Shop"
                  className="h-28 w-28 rounded-3xl object-contain"
                />
                <p className="mt-4 text-sm font-bold text-white/85">
                  Your next top-up is one click away.
                </p>
              </div>
            )}

            <div className="glass-panel absolute -bottom-4 left-4 hidden items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-bold text-white sm:inline-flex lg:left-auto lg:-right-3">
              <BadgeCheck className="h-4 w-4 text-emerald-300" /> Order tracking enabled
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {TRUST_ITEMS.map(({ icon: Icon, title, subtitle }) => (
          <div
            key={title}
            className="card flex items-center gap-3 p-3 dark:border-[#3a242b] sm:p-4"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#800020]/10 text-[#800020] dark:bg-[#D94A65]/10 dark:text-[#F1A7B6]">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-[#101010] dark:text-[#f7f2f3]">
                {title}
              </p>
              <p className="truncate text-[11px] text-neutral-600 dark:text-neutral-300">
                {subtitle}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Promotional banners */}
      {Array.isArray(settings.banners) && settings.banners.length > 0 && (
        <section className="pt-10 sm:pt-12">
          <div className="grid gap-4 md:grid-cols-2">
            {settings.banners.map(
              (b: { id: string; title: string; subtitle: string; ctaLabel?: string; ctaHref?: string }) => (
                <div
                  key={b.id}
                  className="card-accent-top hover-lift flex flex-col justify-between rounded-2xl border border-[#800020]/15 bg-white p-6 shadow-sm dark:border-[#3a242b] dark:bg-[#1b1115]"
                >
                  <div>
                    <h2 className="text-lg font-extrabold text-[#800020] dark:text-[#F1A7B6]">{b.title}</h2>
                    <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{b.subtitle}</p>
                  </div>
                  {b.ctaHref && (
                    <Link
                      href={b.ctaHref}
                      className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-extrabold text-[#800020] hover:gap-2 dark:text-[#F1A7B6]"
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

      {/* Categories as game tiles */}
      <section className="pt-12 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow mb-1 dark:text-[#F1A7B6]">Choose your game</p>
            <h2 className="text-xl font-black text-[#101010] dark:text-[#f7f2f3] sm:text-3xl">
              Explore Categories
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
              Database-driven digital categories — pick one and go.
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-extrabold text-[#800020] hover:gap-2 dark:text-[#F1A7B6]"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {(categories as CategoryDTO[]).map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="game-tile group flex min-h-[142px] flex-col justify-between rounded-2xl border border-white/10 p-4 text-white"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-sm font-black backdrop-blur">
                  {cat.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold text-white/80 backdrop-blur">
                  {cat._count?.products ?? 0} items
                </span>
              </div>
              <div>
                <h3 className="line-clamp-2 text-sm font-extrabold leading-snug">{cat.name}</h3>
                <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#F1A7B6] transition-all group-hover:gap-2">
                  Explore <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured drops */}
      <section className="pt-12 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow mb-1 inline-flex items-center gap-1.5 dark:text-[#F1A7B6]">
              <Flame className="h-3.5 w-3.5" /> Trending now
            </p>
            <h2 className="text-xl font-black text-[#101010] dark:text-[#f7f2f3] sm:text-3xl">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
              Hand-picked top-ups &amp; digital passes.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-extrabold text-[#800020] hover:gap-2 dark:text-[#F1A7B6]"
          >
            See Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {featuredList.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="store-hero relative mt-14 overflow-hidden rounded-3xl p-6 text-white sm:p-10">
        <div className="hero-aurora animate-float -right-10 -top-16 h-56 w-56 bg-[#D94A65]/25" />
        <div className="relative z-10">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#F1A7B6]">
            Simple by design
          </p>
          <h2 className="mt-2 text-2xl font-black sm:text-3xl">From cart to credits in 3 steps</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
            {STEPS.map((step) => (
              <div key={step.number} className="flex gap-4">
                <span className="step-badge shrink-0">{step.number}</span>
                <div>
                  <h3 className="text-base font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">{step.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Best sellers */}
      <section className="pt-12 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow mb-1 dark:text-[#F1A7B6]">Customer favorites</p>
            <h2 className="text-xl font-black text-[#101010] dark:text-[#f7f2f3] sm:text-3xl">
              Best Sellers
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
              Most popular among MiyxMoto customers.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {(bestSellers as ProductDTO[]).slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mt-14 flex flex-col items-start justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#4A0018] via-[#800020] to-[#D94A65] p-6 text-white shadow-[0_18px_40px_rgba(80,0,24,0.2)] sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-pink-100">
            Ready when you are
          </p>
          <h2 className="mt-2 text-2xl font-black sm:text-3xl">Your next top-up starts here.</h2>
          <p className="mt-1 text-sm text-white/75">
            Browse the full catalog and check out as a guest — no account needed.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-extrabold text-[#800020] transition hover:-translate-y-0.5"
        >
          Shop Now <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </PageShell>
  );
}
