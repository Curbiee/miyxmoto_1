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
      <section className="-mx-4 -mt-6 border-b border-neutral-200 bg-[#f6f3f1] dark:border-[#3a242b] dark:bg-[#160d10] sm:-mx-6 lg:-mx-8">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <p className="eyebrow animate-fade-up">Digital goods, priced in PHP</p>
            <h1 className="animate-fade-up anim-delay-1 mt-4 max-w-3xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-5xl lg:text-6xl">
              Game credits and subscriptions,
              <span className="block text-[#800020] dark:text-[#f1a7b6]">without the hassle.</span>
            </h1>
            <p className="animate-fade-up anim-delay-2 mt-5 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
              {settings.description ||
                'Top-ups, passes, and digital essentials with clear pricing and a checkout that stays simple.'}
            </p>

            <form
              action="/products"
              method="GET"
              className="animate-fade-up anim-delay-2 mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row"
            >
              <label className="sr-only" htmlFor="home-search">
                Search products
              </label>
              <div className="flex min-h-12 flex-1 items-center gap-3 border border-neutral-300 bg-white px-4 dark:border-[#4a2f36] dark:bg-[#1b1115]">
                <Search className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                <input
                  id="home-search"
                  type="text"
                  name="q"
                  placeholder="Search a game or product"
                  className="w-full bg-transparent text-sm text-[#101010] outline-none placeholder:text-neutral-400 dark:text-[#f7f2f3]"
                />
              </div>
              <button type="submit" className="btn-primary min-h-12 px-6 text-sm font-semibold">
                Search
              </button>
            </form>

            <div className="animate-fade-up anim-delay-3 mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 font-semibold text-[#800020] underline decoration-[#800020]/30 underline-offset-4 transition hover:decoration-[#800020] dark:text-[#f1a7b6] dark:decoration-[#f1a7b6]/30"
              >
                Browse all products <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/orders"
                className="inline-flex items-center gap-2 font-semibold text-neutral-700 underline decoration-neutral-300 underline-offset-4 transition hover:text-[#101010] dark:text-neutral-300 dark:decoration-neutral-600 dark:hover:text-white"
              >
                Track an order
              </Link>
            </div>

            <dl className="animate-fade-up anim-delay-4 mt-10 grid gap-x-8 gap-y-4 border-t border-neutral-200 pt-6 dark:border-[#3a242b] sm:grid-cols-3">
              {NOTES.map((note) => (
                <div key={note.label}>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                    {note.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#101010] dark:text-[#f7f2f3]">
                    {note.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-fade-up anim-delay-2 lg:col-span-5">
            {featuredItem ? (
              <Link
                href={`/products/${featuredItem.slug}`}
                className="group block border border-neutral-200 bg-white transition-colors hover:border-[#800020]/40 dark:border-[#3a242b] dark:bg-[#1b1115]"
              >
                <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-4 py-3 dark:border-[#3a242b]">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                    Featured this week
                  </span>
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {featuredItem.category?.name || 'Digital product'}
                  </span>
                </div>
                <div className="aspect-[4/3] overflow-hidden bg-[#efe8e6] dark:bg-[#241418]">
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
                      <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3]">
                        {featuredItem.name}
                      </h2>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {featuredItem.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">From</p>
                      <p className="mt-1 text-lg font-semibold text-[#101010] dark:text-[#f7f2f3]">
                        {formatPhpFromCentavos(featuredMin)}
                      </p>
                    </div>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#800020] dark:text-[#f1a7b6]">
                    View product <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ) : (
              <div className="flex aspect-[4/5] flex-col items-center justify-center border border-neutral-200 bg-white p-10 text-center dark:border-[#3a242b] dark:bg-[#1b1115]">
                <img src="/logo.png" alt="MiyxMoto Shop" className="h-24 w-24 rounded-full object-contain" />
                <p className="mt-5 font-serif text-2xl text-[#101010] dark:text-[#f7f2f3]">MiyxMoto Shop</p>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">Digital essentials, ready when you are.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {Array.isArray(settings.banners) && settings.banners.length > 0 && (
        <section className="border-b border-neutral-200 py-8 dark:border-[#3a242b]">
          <div className="grid gap-6 md:grid-cols-2">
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
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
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

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
          {categoryList.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group border-t border-neutral-300 pt-4 transition-colors hover:border-[#800020] dark:border-[#4a2f36] dark:hover:border-[#d94a65]"
            >
              <div className="aspect-[4/5] overflow-hidden bg-[#efe8e6] dark:bg-[#241418]">
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-end bg-[#4A0018] p-4">
                    <span className="font-serif text-3xl font-semibold text-[#f5e8ea]">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-[#101010] dark:text-[#f7f2f3]">{cat.name}</p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {cat._count?.products ?? 0} products
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="py-12 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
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

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {featuredList.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="border-y border-neutral-200 py-12 dark:border-[#3a242b] sm:py-14">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
              Simple from start to finish.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              No account, no clutter. Just the details needed to deliver your order.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {STEPS.map((step) => (
              <div key={step.number} className="border-t border-neutral-300 pt-4 dark:border-[#4a2f36]">
                <p className="font-mono text-xs font-medium tracking-[0.14em] text-[#800020] dark:text-[#f1a7b6]">{step.number}</p>
                <h3 className="mt-3 text-base font-semibold text-[#101010] dark:text-[#f7f2f3]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-[#3a242b]">
          <div>
            <p className="eyebrow">Best sellers</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-4xl">
              What people come back for
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {bestSellerList.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="mt-4 border border-neutral-200 bg-white px-6 py-8 dark:border-[#3a242b] dark:bg-[#1b1115] sm:flex sm:items-end sm:justify-between sm:gap-8 sm:px-8">
        <div>
          <p className="eyebrow">Ready when you are</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3]">
            Find what you need and check out.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            Browse the catalog, pay with GCash or QR Ph, and keep the tracking reference for updates.
          </p>
        </div>
        <Link href="/products" className="btn-primary mt-6 inline-flex min-h-12 shrink-0 items-center gap-2 px-6 text-sm font-semibold sm:mt-0">
          Shop the catalog <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </PageShell>
  );
}
