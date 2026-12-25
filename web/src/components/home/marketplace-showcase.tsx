"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Search,
  Sparkles,
  Star,
} from "lucide-react";

import { formatPrice, productMeta, type Product } from "@/lib/products";
import { ProductCard } from "@/components/home/product-card";

const POPULAR_SEARCHES = [
  { label: "SaaS UI Kits", terms: ["saas", "ui kit", "dashboard", "figma"] },
  { label: "Next.js Templates", terms: ["next.js", "template", "starter"] },
  { label: "3D Icons", terms: ["3d", "icon", "illustration", "vector"] },
  { label: "Pitch Decks", terms: ["pitch", "deck", "presentation"] },
];

const FEATURED_CREATORS = [
  {
    name: "Elena Rostova",
    initials: "ER",
    rating: "4.9",
    focus: "UI Systems & E-books",
    products: 14,
  },
  {
    name: "Marcus Chen",
    initials: "MC",
    rating: "5.0",
    focus: "Full-Stack Starters",
    products: 9,
  },
  {
    name: "Clara Vance",
    initials: "CV",
    rating: "4.9",
    focus: "Vector & 3D Packs",
    products: 22,
  },
];

interface MarketplaceShowcaseProps {
  products: Product[];
  loadError?: boolean;
}

export function MarketplaceShowcase({
  products,
  loadError = false,
}: MarketplaceShowcaseProps) {
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [activeChip, setActiveChip] = useState<string | null>(null);

  const activeSearch = POPULAR_SEARCHES.find(
    (chip) => chip.label === activeChip
  );
  const searchTerms = useMemo(() => {
    if (activeSearch) return activeSearch.terms;

    const normalized = query.trim().toLowerCase();
    return normalized ? [normalized] : [];
  }, [activeSearch, query]);
  const searchLabel = activeChip ?? query.trim();

  const featured = useMemo(() => {
    if (searchTerms.length === 0) return products.slice(0, 6);

    return products
      .filter((product) => {
        const haystack = [
          product.name,
          product.shortDescription,
          product.description,
          ...(product.tags ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchTerms.some((term) => haystack.includes(term));
      })
      .slice(0, 6);
  }, [products, searchTerms]);

  const trending = useMemo(
    () =>
      [...products]
        .sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price))
        .slice(0, 3),
    [products]
  );

  const primary = products[0];
  const secondary = products[1];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActiveChip(null);
  };

  const handleChip = (chip: string) => {
    setActiveChip((current) => (current === chip ? null : chip));
    setQuery("");
  };

  return (
    <>
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative overflow-hidden border-b border-zinc-200 bg-gradient-to-b from-white via-white to-zinc-50 dark:border-zinc-800 dark:from-black dark:via-black dark:to-zinc-950"
      >
        <div className="pointer-events-none absolute -left-24 top-24 size-72 rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-900/20" />
        <div className="pointer-events-none absolute -right-20 bottom-0 size-80 rounded-full bg-fuchsia-200/40 blur-3xl dark:bg-fuchsia-900/20" />

        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300">
              <Sparkles className="size-3.5 text-indigo-500" />
              14,200+ vetted digital assets from independent studios
            </p>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-6xl dark:text-zinc-50">
              Crafted digital assets
              <br />
              for teams who ship fast.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
              Discover production-ready UI kits, website templates, clean source
              code, illustrations, and pitch decks built by top independent
              designers and engineers.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-8 flex w-full max-w-xl flex-col gap-2 rounded-2xl border border-zinc-200 bg-white p-2 shadow-lg shadow-zinc-200/50 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none"
            >
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="size-5 shrink-0 text-zinc-400" />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveChip(null);
                  }}
                  placeholder="Search Figma UI kits, Next.js starters, 3D icons..."
                  aria-label="Search assets"
                  className="h-11 w-full bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
                />
              </div>
              <motion.button
                type="submit"
                whileHover={reduceMotion ? undefined : { y: -1 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                className="h-11 shrink-0 rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                Search Assets
              </motion.button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-zinc-400">Popular:</span>
              {POPULAR_SEARCHES.map((chip) => (
                <motion.button
                  key={chip.label}
                  type="button"
                  onClick={() => handleChip(chip.label)}
                  whileHover={reduceMotion ? undefined : { y: -1 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    activeChip === chip.label
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
                      : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {chip.label}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="relative hidden h-[380px] lg:block">
            <div className="absolute inset-0 rounded-[36px] border border-white/60 bg-gradient-to-br from-indigo-100 via-white to-fuchsia-100 shadow-inner dark:border-zinc-800 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900" />
            <div className="absolute left-6 top-10 w-72 rounded-2xl border border-zinc-200 bg-white/90 p-5 shadow-2xl backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-indigo-500">
                  Featured
                </span>
                <Star className="size-4 fill-amber-400 text-amber-400" />
              </div>
              <p className="mt-8 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {primary?.name ?? "Linearity UI System"}
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {primary ? productMeta(primary) : "Figma + Tailwind"}
              </p>
              <p className="mt-6 text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                {primary ? formatPrice(primary.discountPrice ?? primary.price) : "$68"}
              </p>
            </div>
            <div className="absolute bottom-8 right-2 w-64 rounded-2xl border border-zinc-200 bg-white/90 p-5 shadow-2xl backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                New
              </span>
              <p className="mt-5 text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {secondary?.name ?? "Monolith Folio"}
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {secondary ? productMeta(secondary) : "Website template"}
              </p>
              <Link
                href="/explore"
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
              >
                Explore <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        id="featured"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mx-auto max-w-6xl px-6 py-20"
      >
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
              Curated marketplace
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
              Featured products
            </h2>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            Browse all assets <ArrowRight className="size-4" />
          </Link>
        </div>

        {loadError ? (
          <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            Products could not be loaded from the API. Showing the static
            marketplace preview.
          </p>
        ) : null}

        {featured.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product, index) => (
              <ProductCard
                key={`${product._id || product.slug || product.name}-${index}`}
                product={product}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-14 text-center dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              No products match “{searchLabel || "your search"}”.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveChip(null);
              }}
              className="mt-4 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Clear filters
            </button>
          </div>
        )}
      </motion.section>

      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="border-y border-zinc-200 bg-zinc-50/70 py-20 dark:border-zinc-800 dark:bg-zinc-950/50"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                Trending this week
              </h2>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              >
                See all <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
              {trending.map((product, index) => (
                <article
                  key={`${product._id || product.slug || product.name}-${index}`}
                  className="flex items-center gap-4 p-4 transition hover:bg-zinc-50 dark:hover:bg-zinc-900"
                >
                  <span className="text-sm font-semibold tabular-nums text-zinc-300 dark:text-zinc-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {product.name}
                    </h3>
                    <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {productMeta(product)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {formatPrice(product.discountPrice ?? product.price)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {Number(product.totalSales ?? 0) > 0
                        ? `${product.totalSales} sales`
                        : "New listing"}
                    </p>
                  </div>
                </article>
              ))}
              {trending.length === 0 ? (
                <p className="p-6 text-sm text-zinc-500">No products yet.</p>
              ) : null}
            </div>
          </div>

          <div>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                Featured creators
              </h2>
              <Link
                href="/become-a-seller"
                className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Join as creator
              </Link>
            </div>

            <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
              {FEATURED_CREATORS.map((creator) => (
                <article key={creator.name} className="flex items-center gap-4 p-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-semibold text-white">
                    {creator.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                        {creator.name}
                      </h3>
                      <BadgeCheck className="size-4 shrink-0 text-indigo-500" />
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {creator.focus} · {creator.products} products
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    {creator.rating}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </>
  );
}
