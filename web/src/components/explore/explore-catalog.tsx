"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";

import {
  categoryLabel,
  formatPrice,
  productMeta,
  type Product,
} from "@/lib/products";

const PAGE_SIZE = 6;
const MAX_PRICE = 150;

const CATEGORY_LABELS: Record<string, string> = {
  "UI Kit": "UI Kits & Systems",
  "Website Template": "Website Templates",
  "Source Code": "Source Code",
  Illustrations: "3D & Illustrations",
  Presentation: "E-books & Decks",
  Graphics: "Graphics & Branding",
};

const FILE_FORMATS = [
  {
    label: "Figma",
    matches: (product: Product) => hasTag(product, ["figma"]),
  },
  {
    label: "React / Next",
    matches: (product: Product) => hasTag(product, ["react", "next.js", "javascript"]),
  },
  {
    label: "HTML / CSS",
    matches: (product: Product) => hasTag(product, ["html", "css", "tailwind"]),
  },
  {
    label: "SVG / PNG",
    matches: (product: Product) =>
      hasTag(product, ["svg", "png", "vector", "illustration"]),
  },
  {
    label: "PDF / EPUB",
    matches: (product: Product) =>
      hasTag(product, ["pdf", "epub", "deck", "presentation", "pitch"]),
  },
];

const SORT_OPTIONS = [
  "Most Popular",
  "Newest First",
  "Price: Low to High",
  "Price: High to Low",
];

function hasTag(product: Product, terms: string[]): boolean {
  const tags = (product.tags ?? []).map((tag) => tag.toLowerCase());
  const extras = [product.fileType ?? ""].map((value) => value.toLowerCase());
  return [...tags, ...extras].some((value) =>
    terms.some((term) => value.includes(term))
  );
}

function effectivePrice(product: Product): number {
  return product.discountPrice ?? product.price;
}

interface ExploreCatalogProps {
  products: Product[];
  initialCategory?: string;
  loadError?: boolean;
}

export function ExploreCatalog({
  products,
  initialCategory = "All products",
  loadError = false,
}: ExploreCatalogProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(() =>
    initialCategory === "All products" ||
    products.some((product) => categoryLabel(product) === initialCategory)
      ? initialCategory
      : "All products"
  );
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [minRating, setMinRating] = useState(0);
  const [formats, setFormats] = useState<string[]>([]);
  const [sort, setSort] = useState(SORT_OPTIONS[0]);
  const [page, setPage] = useState(1);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      const label = categoryLabel(product);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return [
      { value: "All products", label: "All products", count: products.length },
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([value, count]) => ({
          value,
          label: CATEGORY_LABELS[value] ?? value,
          count,
        })),
    ];
  }, [products]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      if (term) {
        const haystack = [
          product.name,
          product.shortDescription,
          product.description,
          ...(product.tags ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      if (category !== "All products" && categoryLabel(product) !== category) {
        return false;
      }

      if (effectivePrice(product) / 100 > maxPrice) return false;
      if (minRating > 0 && Number(product.averageRating ?? 0) < minRating) {
        return false;
      }

      if (
        formats.length > 0 &&
        !formats.some((label) =>
          FILE_FORMATS.find((format) => format.label === label)?.matches(product)
        )
      ) {
        return false;
      }

      return true;
    });
  }, [products, search, category, maxPrice, minRating, formats]);

  const sorted = useMemo(() => {
    const list = [...filtered];

    if (sort === "Price: Low to High") {
      list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    } else if (sort === "Price: High to Low") {
      list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    } else if (sort === "Newest First") {
      list.reverse();
    } else {
      list.sort(
        (a, b) =>
          Number(b.totalSales ?? 0) - Number(a.totalSales ?? 0) ||
          Number(b.averageRating ?? 0) - Number(a.averageRating ?? 0)
      );
    }

    return list;
  }, [filtered, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleProducts = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    category !== "All products" ||
    maxPrice < MAX_PRICE ||
    minRating > 0 ||
    formats.length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const toggleFormat = (label: string) => {
    setFormats((current) =>
      current.includes(label)
        ? current.filter((value) => value !== label)
        : [...current, label]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("All products");
    setMaxPrice(MAX_PRICE);
    setMinRating(0);
    setFormats([]);
    setPage(1);
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
            PixelMart marketplace
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
            Explore digital products
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-500 dark:text-zinc-400">
            Browse production-ready UI kits, website templates, source code,
            and creative assets from independent designers and engineers.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <form
            onSubmit={handleSubmit}
            className="flex h-11 flex-1 items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 shadow-sm sm:w-72 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <Search className="size-4 shrink-0 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search kits, templates, code..."
              aria-label="Search products"
              className="h-full w-full bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
            />
          </form>

          <label className="flex h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span className="whitespace-nowrap text-xs">Sort:</span>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              aria-label="Sort products"
              className="h-full w-full bg-transparent text-sm font-medium text-zinc-900 outline-none dark:text-zinc-100"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Showing{" "}
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {visibleProducts.length}
          </span>{" "}
          of {products.length} assets ready for instant download.
        </p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <X className="size-3.5" />
            Clear all filters
          </button>
        ) : null}
      </div>

      {loadError ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Products could not be loaded from the API. Please try again later.
        </p>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-2 border-b border-zinc-100 pb-4 dark:border-zinc-800">
            <SlidersHorizontal className="size-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Filters
            </h2>
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Categories
            </legend>
            <div className="mt-3 space-y-2.5">
              {categories.map((item) => (
                <label
                  key={item.value}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300"
                >
                  <input
                    type="radio"
                    name="category"
                    checked={category === item.value}
                    onChange={() => {
                      setCategory(item.value);
                      setPage(1);
                    }}
                    className="size-4 accent-indigo-600"
                  />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-xs tabular-nums text-zinc-400">
                    {item.count}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-7 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Price range (USD)
            </legend>
            <div className="mt-3 flex items-center justify-between text-sm font-medium text-zinc-900 dark:text-zinc-100">
              <span>$0</span>
              <span>${maxPrice}</span>
            </div>
            <input
              type="range"
              min={0}
              max={MAX_PRICE}
              step={5}
              value={maxPrice}
              onChange={(event) => {
                setMaxPrice(Number(event.target.value));
                setPage(1);
              }}
              aria-label="Maximum price"
              className="mt-3 w-full accent-indigo-600"
            />
          </fieldset>

          <fieldset className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Minimum rating
            </legend>
            <div className="mt-3 space-y-2.5">
              {[
                { value: 4.5, label: "4.5 stars & up" },
                { value: 4, label: "4.0 stars & up" },
                { value: 0, label: "All ratings" },
              ].map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300"
                >
                  <input
                    type="radio"
                    name="rating"
                    checked={minRating === option.value}
                    onChange={() => {
                      setMinRating(option.value);
                      setPage(1);
                    }}
                    className="size-4 accent-indigo-600"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              File format
            </legend>
            <div className="mt-3 space-y-2.5">
              {FILE_FORMATS.map((format) => (
                <label
                  key={format.label}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300"
                >
                  <input
                    type="checkbox"
                    checked={formats.includes(format.label)}
                    onChange={() => toggleFormat(format.label)}
                    className="size-4 accent-indigo-600"
                  />
                  {format.label}
                </label>
              ))}
            </div>
          </fieldset>
        </aside>

        <section>
          {visibleProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {visibleProducts.map((product) => (
                <ExploreProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-20 text-center dark:border-zinc-700">
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                No products match your filters.
              </p>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                Try a different search, category, or price range.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Clear all filters
              </button>
            </div>
          )}

          {sorted.length > 0 ? (
            <nav
              aria-label="Pagination"
              className="mt-10 flex items-center justify-between border-t border-zinc-200 pt-6 dark:border-zinc-800"
            >
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300"
              >
                <ChevronLeft className="size-4" />
                Previous
              </button>

              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Page {currentPage} of {pageCount}
              </p>

              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
                disabled={currentPage === pageCount}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300"
              >
                Next
                <ChevronRight className="size-4" />
              </button>
            </nav>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function ExploreProductCard({ product }: { product: Product }) {
  const hasRating = Number(product.averageRating ?? 0) > 0;
  const rating = hasRating ? Number(product.averageRating).toFixed(1) : "New";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        {product.thumbnail ? (
          <Image
            src={product.thumbnail}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-400">
            No preview available
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-sm backdrop-blur dark:bg-zinc-900/90 dark:text-zinc-100">
          {product.fileType ?? "Asset"}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          <Star className="size-3 fill-amber-400 text-amber-400" />
          {rating}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-sm font-semibold leading-snug tracking-tight text-zinc-950 dark:text-zinc-50">
          {product.name}
        </h3>
        <p className="mt-1.5 truncate text-xs text-zinc-400">
          by PixelMart creator · {productMeta(product)}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {formatPrice(effectivePrice(product))}
            </span>
            {product.discountPrice ? (
              <span className="text-xs text-zinc-400 line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            Inspect
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
