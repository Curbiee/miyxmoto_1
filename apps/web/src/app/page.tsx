import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, Search } from 'lucide-react';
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

const STEPS = [
  {
    number: '01',
    title: 'Choose a product',
    detail: 'Pick the game, pass, or subscription you need.',
  },
  {
    number: '02',
    title: 'Enter delivery details',
    detail: 'Only the account information needed to fulfill the order.',
  },
  {
    number: '03',
    title: 'Pay and track',
    detail: 'Pay with GCash or QR Ph, then follow the order status.',
  },
];

const NOTES = [
  { label: 'Payments', value: 'GCash and QR Ph' },
  { label: 'Fulfillment', value: 'Manual, with order tracking' },
  { label: 'Checkout', value: 'Guest checkout, no account needed' },
];

export default async function HomePage() {
  const { settings, categories, featured, bestSellers } = await getHomepageData();

  if (settings?.maintenanceMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f4f2] px-6 text-[#101010] dark:bg-[#12090c] dark:text-[#f7f2f3]">
        <div className="w-full max-w-md border-t-2 border-[#800020] bg-white p-8 shadow-sm dark:bg-[#1b1115]">
          <img
            src="/logo.png"
            alt="MiyxMoto Shop"
            className="h-16 w-16 rounded-full border border-neutral-200 object-cover dark:border-[#3a242b]"
          />
          <p className="eyebrow mt-6">MiyxMoto Shop</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
            {settings.storeName || 'MiyxMoto Shop'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            {settings.maintenanceMessage || 'We are currently performing scheduled maintenance.'}
          </p>
        </div>
      </div>
    );
  }

  const featuredList = featured as ProductDTO[];
  const bestSellerList = bestSellers as ProductDTO[];
  const categoryList = categories as CategoryDTO[];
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
      <section className="maroon-ink relative -mx-4 -mt-6 overflow-hidden border-b border-[#2a000d] sm:-mx-6 lg:-mx-8">
        <div aria-hidden="true" className="maroon-grid pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="maroon-watermark pointer-events-none absolute -right-12 -top-24 hidden text-[28rem] lg:block">
          M
        </div>
        <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-10 flex-col items-center justify-center border-r border-white/10 lg:flex">
          <span className="[writing-mode:vertical-rl] text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f1c9d3]">
            MiyxMoto · Digital goods
          </span>
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-16 lg:py-14">
          <div className="flex items-center justify-between gap-4 border-b border-white/20 pb-4 text-[11px] font-medium uppercase tracking-[0.18em] text-[#f1c9d3]">
            <span className="flex items-center gap-3">
              <span aria-hidden="true" className="h-2 w-2 bg-[#f1a7b6]" />
              MiyxMoto Shop
            </span>
            <span>Digital goods · PHP</span>
          </div>

          <div className="grid gap-10 pt-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="animate-fade-up text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">
                Game credits &amp; digital goods
              </p>
              <h1 className="animate-fade-up anim-delay-1 mt-5 max-w-3xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Top up your game.
                <span className="mt-2 block text-[#f1a7b6]">Keep it moving.</span>
              </h1>
              <p className="animate-fade-up anim-delay-2 mt-6 max-w-xl text-base leading-relaxed text-[#f4dfe4]">
                {settings.description ||
                  'Top-ups, passes, and digital essentials with clear pricing and a checkout that stays simple.'}
              </p>

              <form
                action="/products"
                method="GET"
                className="animate-fade-up anim-delay-2 mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row"
              >
                <label className="sr-only" htmlFor="home-search">
                  Search products
                </label>
                <div className="maroon-paper flex min-h-12 flex-1 items-center gap-3 border border-[#e7d9dc] px-4">
                  <Search className="h-4 w-4 shrink-0 text-[#800020]" />
                  <input
                    id="home-search"
                    type="text"
                    name="q"
                    placeholder="Search a game or product"
                    className="w-full bg-transparent text-sm text-[#2a000d] outline-none placeholder:text-[#9b7d85]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-12 bg-[#f7f2f3] px-6 text-sm font-semibold text-[#4A0018] transition hover:bg-white"
                >
                  Search
                </button>
              </form>

              <div className="animate-fade-up anim-delay-3 mt-4 flex flex-wrap gap-2">
                <Link
                  href="/products"
                  className="quick-chip border border-white/30 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#f7f2f3] hover:text-[#4A0018]"
                >
                  All products
                </Link>
                {categoryList.slice(0, 4).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?category=${cat.slug}`}
                    className="quick-chip border border-white/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f1c9d3] hover:bg-[#f7f2f3] hover:text-[#4A0018]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>

              <div className="animate-fade-up anim-delay-3 mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 border-b border-[#f1a7b6] pb-1 font-semibold text-white transition hover:border-white"
                >
                  Browse all products <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-2 text-[#f4dfe4] underline decoration-white/30 underline-offset-4 transition hover:text-white"
                >
                  Track an order
                </Link>
              </div>
            </div>

            <div className="animate-fade-up anim-delay-2 lg:col-span-5">
              {featuredItem ? (
                <Link href={`/products/${featuredItem.slug}`} className="registration group relative block">
                  <div aria-hidden="true" className="pointer-events-none absolute -bottom-5 -left-5 z-10 hidden sm:block">
                    <div className="brand-seal relative">
                      <span className="font-serif text-3xl font-medium leading-none">M</span>
                      <span className="brand-seal-label">Digital goods</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-b border-white/20 pb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f1c9d3]">
                    <span>Featured this week</span>
                    <span>{featuredItem.category?.name || 'Digital product'}</span>
                  </div>
                  <div className="maroon-paper mt-4 border border-[#e7d9dc]">
                    <div className="aspect-[4/3] overflow-hidden bg-[#efe8e6]">
                      {featuredItem.imageUrl ? (
                        <img
                          src={featuredItem.imageUrl}
                          alt={featuredItem.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-end bg-[#4A0018] p-6">
                          <span className="font-serif text-5xl font-semibold tracking-tight text-[#f5e8ea]">
                            {featuredItem.name.slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#2a000d]">
                            {featuredItem.name}
                          </h2>
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#6b4b54]">
                            {featuredItem.description}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[11px] uppercase tracking-[0.12em] text-[#800020]">From</p>
                          <p className="mt-1 text-lg font-semibold text-[#4A0018]">
                            {formatPhpFromCentavos(featuredMin)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#e7d9dc] pt-4">
                        <span className="text-sm font-semibold text-[#800020]">View product</span>
                        <span className="flex h-8 w-8 items-center justify-center bg-[#800020] text-white transition-transform group-hover:translate-x-1">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="maroon-paper flex aspect-[4/5] flex-col items-center justify-center border border-[#e7d9dc] p-10 text-center">
                  <img src="/logo.png" alt="MiyxMoto Shop" className="h-20 w-20 rounded-full object-contain" />
                  <p className="mt-5 font-serif text-2xl text-[#4A0018]">MiyxMoto Shop</p>
                  <p className="mt-2 text-sm text-[#6b4b54]">Digital essentials, ready when you are.</p>
                </div>
              )}
            </div>
          </div>

          <dl
            data-reveal
            style={{ '--reveal-delay': '360ms' } as React.CSSProperties}
            className="mt-12 grid gap-x-8 gap-y-5 border-t border-white/20 pt-6 text-[#f4dfe4] sm:grid-cols-3"
          >
            {NOTES.map((note) => (
              <div key={note.label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f1a7b6]">
                  {note.label}
                </dt>
                <dd className="mt-1 text-sm font-medium text-white">{note.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {Array.isArray(settings.banners) && settings.banners.length > 0 && (
        <section className="border-b border-neutral-200 py-8 dark:border-[#3a242b]">
          <div data-reveal className="grid gap-6 md:grid-cols-2">
            {settings.banners.map(
              (b: { id: string; title: string; subtitle: string; ctaLabel?: string; ctaHref?: string }) => (
                <div key={b.id} className="border-t border-neutral-300 pt-4 dark:border-[#4a2f36]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">Note</p>
                  <h2 className="mt-2 text-lg font-semibold text-[#101010] dark:text-[#f7f2f3]">{b.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{b.subtitle}</p>
                  {b.ctaHref && (
                    <Link
                      href={b.ctaHref}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#800020] underline decoration-[#800020]/30 underline-offset-4 dark:text-[#f1a7b6]"
                    >
                      {b.ctaLabel || 'Learn more'} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              ),
            )}
          </div>
        </section>
      )}

      <section className="py-12 sm:py-14">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
            <span aria-hidden="true" className="rule-draw mb-4 block h-0.5 w-12 bg-[#800020] dark:bg-[#d94a65]" />
            <p className="eyebrow">Categories</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
              Shop by game
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#800020] dark:text-[#f1a7b6]"
          >
            All categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div
          data-reveal="stagger"
          style={{ '--reveal-delay': '80ms' } as React.CSSProperties}
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        >
          {categoryList.slice(0, 5).map((cat, index) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className={`group relative min-h-[150px] overflow-hidden border border-neutral-200 bg-[#1b1115] transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#800020] dark:border-[#3a242b] dark:hover:border-[#d94a65] ${
                index === 0 ? 'col-span-2 row-span-2 min-h-[280px] sm:min-h-[320px]' : ''
              }`}
            >
              <div className="absolute inset-0">
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-end bg-[#4A0018] p-5">
                    <span className="font-serif text-5xl font-semibold text-[#f5e8ea]">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#210008]/90 via-[#210008]/25 to-transparent"
              />
              <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 font-mono text-[10px] font-semibold text-white">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <span aria-hidden="true" className="h-2 w-2 bg-[#f1a7b6]" />
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                <div>
                  <p className="font-serif text-xl font-semibold leading-tight text-white sm:text-2xl">
                    {cat.name}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#f1c9d3]">
                    {cat._count?.products ?? 0} products
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#f7f2f3] text-[#4A0018] transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
          <Link
            href="/categories"
            className="group col-span-2 flex min-h-[150px] flex-col justify-between border border-[#2a000d] bg-[#800020] p-5 text-white transition hover:bg-[#6b001b] sm:col-span-1 lg:col-span-2"
          >
            <span className="font-mono text-[11px] font-semibold text-[#f1c9d3]">ALL</span>
            <div>
              <p className="font-serif text-2xl font-semibold leading-tight">Browse all categories</p>
              <span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#f1c9d3] transition group-hover:text-white">
                See the full list <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="py-12 sm:py-14">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
            <span aria-hidden="true" className="rule-draw mb-4 block h-0.5 w-12 bg-[#800020] dark:bg-[#d94a65]" />
            <p className="eyebrow">Featured</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
              A few good picks
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">Popular top-ups and passes, ready to order.</p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#800020] dark:text-[#f1a7b6]"
          >
            See catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div
          data-reveal="stagger"
          style={{ '--reveal-delay': '80ms' } as React.CSSProperties}
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4"
        >
          {featuredList.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="maroon-ink relative -mx-4 overflow-hidden border-y border-[#2a000d] px-4 py-12 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 lg:py-14">
        <div aria-hidden="true" className="maroon-grid pointer-events-none absolute inset-0 opacity-50" />
        <div data-reveal className="relative mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <span aria-hidden="true" className="rule-draw mb-5 block h-0.5 w-12 bg-[#f1a7b6]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">How it works</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Three steps. No clutter.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#f4dfe4]">
              No account needed. Just the details required to deliver your order.
            </p>
          </div>
          <div
            data-reveal="stagger"
            style={{ '--reveal-delay': '160ms' } as React.CSSProperties}
            className="grid gap-6 border-t border-white/20 pt-6 sm:grid-cols-3 lg:col-span-8"
          >
            {STEPS.map((step) => (
              <div key={step.number} className="border-l border-white/20 pl-5 first:border-l-0 first:pl-0 sm:first:border-l sm:first:pl-5">
                <p className="font-mono text-xs font-medium tracking-[0.14em] text-[#f1a7b6]">{step.number}</p>
                <h3 className="mt-3 text-base font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#f4dfe4]">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-14">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
            <span aria-hidden="true" className="rule-draw mb-4 block h-0.5 w-12 bg-[#800020] dark:bg-[#d94a65]" />
            <p className="eyebrow">Best sellers</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
              What people come back for
            </h2>
          </div>
        </div>

        <div
          data-reveal="stagger"
          style={{ '--reveal-delay': '80ms' } as React.CSSProperties}
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4"
        >
          {bestSellerList.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="maroon-ink relative mt-4 overflow-hidden px-6 py-10 sm:px-8 lg:py-12">
        <div aria-hidden="true" className="maroon-grid pointer-events-none absolute inset-0 opacity-50" />
        <div aria-hidden="true" className="maroon-watermark pointer-events-none absolute -bottom-20 right-8 hidden text-[22rem] lg:block">
          M
        </div>
        <div data-reveal className="relative flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span aria-hidden="true" className="rule-draw mb-5 block h-0.5 w-12 bg-[#f1a7b6]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f1a7b6]">Ready when you are</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Find it. Pay. Play.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#f4dfe4]">
              Browse the catalog, pay with GCash or QR Ph, and keep the tracking reference for updates.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 bg-[#f7f2f3] px-6 text-sm font-semibold text-[#4A0018] transition hover:bg-white"
          >
            Shop the catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
