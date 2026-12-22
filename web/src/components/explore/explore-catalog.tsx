"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";

import {
  EXPLORE_PAGE_SIZE,
  formatPrice,
  getProductsPage,
  isValidImageUrl,
  productMeta,
  type CategoryOption,
  type PaginationMeta,
  type Product,
  type ProductSortOption,
} from "@/lib/products";

const MAX_PRICE = 150;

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

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: "popular", label: "Most Popular" },
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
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

function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

function buildExploreUrl(params: {
  page: number;
  q: string;
  category: string;
  minPrice?: number;
  maxPrice?: number;
  sort: ProductSortOption;
  tags: string;
}): string {
  const query = new URLSearchParams();
  if (params.page > 1) query.set("page", String(params.page));
  if (params.q.trim()) query.set("q", params.q.trim());
  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params.minPrice !== undefined && params.minPrice > 0) {
    query.set("minPrice", String(params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    query.set("maxPrice", String(params.maxPrice));
  }
  if (params.tags.trim()) query.set("tags", params.tags.trim());
  if (params.sort !== "popular") query.set("sort", params.sort);

  const qs = query.toString();
  return qs ? `/explore?${qs}` : "/explore";
}

interface ExploreCatalogProps {
  initialItems: Product[];
  initialMeta: PaginationMeta;
  categories: CategoryOption[];
  initialSearch?: string;
  initialCategory?: string;
  initialMinPrice?: number;
  initialMaxPrice?: number;
  initialMaxPriceActive?: boolean;
  initialSort?: ProductSortOption;
  initialTags?: string;
  initialLoadError?: boolean;
}

export function ExploreCatalog({
  initialItems,
  initialMeta,
  categories,
  initialSearch = "",
  initialCategory = "all",
  initialMinPrice,
  initialMaxPrice = MAX_PRICE,
  initialMaxPriceActive = false,
  initialSort = "popular",
  initialTags = "",
  initialLoadError = false,
}: ExploreCatalogProps) {
  const [items, setItems] = useState<Product[]>(initialItems);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);
  const [loadError, setLoadError] = useState(initialLoadError);
  const [isLoading, setIsLoading] = useState(false);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | undefined>(
    initialMaxPriceActive ? initialMaxPrice : undefined
  );
  const [minRating, setMinRating] = useState(0);
  const [formats, setFormats] = useState<string[]>([]);
  const [sort, setSort] = useState<ProductSortOption>(initialSort);
  const [page, setPage] = useState(initialMeta.page || 1);

  const abortRef = useRef<AbortController | null>(null);
  const isFirstRenderRef = useRef(true);
  const sectionTopRef = useRef<HTMLDivElement | null>(null);

  const fetchProducts = useCallback(
    async (query: {
      page: number;
      q: string;
      category: string;
      maxPrice?: number;
      sort: ProductSortOption;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setLoadError(false);

      const url = buildExploreUrl({
        page: query.page,
        q: query.q,
        category: query.category,
        minPrice: initialMinPrice,
        maxPrice: query.maxPrice,
        sort: query.sort,
        tags: initialTags,
      });
      window.history.replaceState(null, "", url);

      try {
        const result = await getProductsPage(
          {
            page: query.page,
            limit: EXPLORE_PAGE_SIZE,
            q: query.q || undefined,
            category: query.category !== "all" ? query.category : undefined,
            minPrice:
              initialMinPrice !== undefined ? initialMinPrice * 100 : undefined,
            maxPrice:
              query.maxPrice !== undefined ? query.maxPrice * 100 : undefined,
            tags: initialTags || undefined,
            sort: query.sort,
          },
          controller.signal
        );

        if (controller.signal.aborted) return;
        setItems(result.items);
        setMeta(result.meta);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [initialMinPrice, initialTags]
  );

  // Debounce search typing and reset to page 1.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;

    const timer = window.setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search]);

  // Debounce maxPrice slider drags and reset to page 1.
  useEffect(() => {
    const nextFilter = maxPrice < MAX_PRICE ? maxPrice : undefined;
    if (nextFilter === maxPriceFilter) return;

    const timer = window.setTimeout(() => {
      setMaxPriceFilter(nextFilter);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [maxPrice, maxPriceFilter]);

  // Fetch from backend whenever server query parameters change (skip initial SSR render).
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    void fetchProducts({
      page,
      q: search,
      category,
      maxPrice: maxPriceFilter,
      sort,
    });
  }, [page, search, category, maxPriceFilter, sort, fetchProducts]);

  // Abort any pending request on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Optional current-page refinements for rating/file format controls that are
  // not yet exposed as backend query parameters.
  const visibleProducts = useMemo(() => {
    if (minRating === 0 && formats.length === 0) return items;

    return items.filter((product) => {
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
  }, [items, minRating, formats]);

  const totalProducts = meta.total;
  const totalPages = Math.max(1, meta.totalPages || Math.ceil(totalProducts / EXPLORE_PAGE_SIZE));
  const currentPage = Math.max(1, meta.page || page);
  const startItem =
    totalProducts === 0 || items.length === 0
      ? 0
      : (currentPage - 1) * meta.limit + 1;
  const endItem =
    totalProducts === 0 || items.length === 0
      ? 0
      : startItem + items.length - 1;

  const pageNumbers = useMemo(
    () => getVisiblePageNumbers(currentPage, totalPages),
    [currentPage, totalPages]
  );

  const hasLocalFilters = minRating > 0 || formats.length > 0;
  const hasActiveFilters =
    searchInput.trim().length > 0 ||
    category !== "all" ||
    maxPriceFilter !== undefined ||
    hasLocalFilters;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed === search && page === 1) {
      void fetchProducts({
        page: 1,
        q: trimmed,
        category,
        maxPrice: maxPriceFilter,
        sort,
      });
      return;
    }
    setSearch(trimmed);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage || isLoading) return;
    setPage(clamped);
    sectionTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleFormat = (label: string) => {
    setFormats((current) =>
      current.includes(label)
        ? current.filter((value) => value !== label)
        : [...current, label]
    );
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("all");
    setMaxPrice(MAX_PRICE);
    setMaxPriceFilter(undefined);
    setMinRating(0);
    setFormats([]);
    setSort("popular");
    setPage(1);
  };

  return (
    <main ref={sectionTopRef} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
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
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search kits, templates, code..."
              aria-label="Search products"
              className="h-full w-full bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </form>

          <label className="flex h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span className="whitespace-nowrap text-xs">Sort:</span>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as ProductSortOption);
                setPage(1);
              }}
              aria-label="Sort products"
              className="h-full w-full bg-transparent py-0 text-sm font-medium leading-none text-zinc-900 outline-none dark:text-zinc-100"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          {isLoading ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-indigo-500" />
              <span>Loading products...</span>
            </>
          ) : (
            <span>
              Showing{" "}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {startItem > 0 ? `${startItem}–${endItem}` : "0"}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {totalProducts}
              </span>{" "}
              approved {totalProducts === 1 ? "asset" : "assets"}
              {hasLocalFilters ? ` (${visibleProducts.length} matching page filter)` : ""}.
            </span>
          )}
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
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>Products could not be loaded from the API. Please try again.</span>
          <button
            type="button"
            onClick={() =>
              void fetchProducts({
                page: currentPage,
                q: search,
                category,
                maxPrice: maxPriceFilter,
                sort,
              })
            }
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:gap-8">
        <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-24 dark:border-zinc-800 dark:bg-zinc-950">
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
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300">
                <input
                  type="radio"
                  name="category"
                  checked={category === "all"}
                  onChange={() => {
                    setCategory("all");
                    setPage(1);
                  }}
                  className="size-4 accent-indigo-600"
                />
                <span className="flex-1">All products</span>
              </label>
              {categories.map((item) => (
                <label
                  key={item._id}
                  title={item.name}
                  className="flex min-w-0 cursor-pointer items-start gap-2.5 rounded-lg px-1 py-2 text-sm leading-5 text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  <input
                    type="radio"
                    name="category"
                    checked={category === item.slug || category === item._id}
                    onChange={() => {
                      setCategory(item.slug);
                      setPage(1);
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-indigo-600"
                  />
                  <span className="min-w-0 flex-1 break-words">{item.name}</span>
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
              <span>{maxPrice >= MAX_PRICE ? `$${MAX_PRICE}+` : `$${maxPrice}`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={MAX_PRICE}
              step={5}
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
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
                    onChange={() => setMinRating(option.value)}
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

        <section aria-busy={isLoading}>
          {isLoading ? (
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: EXPLORE_PAGE_SIZE }).map((_, index) => (
                <div
                  key={index}
                  className="h-80 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
                />
              ))}
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visibleProducts.map((product) => (
                <ExploreProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-20 text-center dark:border-zinc-700">
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                {totalProducts > 0 && currentPage > totalPages
                  ? "This page has no products."
                  : "No products match your filters."}
              </p>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                {totalProducts > 0 && currentPage > totalPages
                  ? "Jump back to page 1 to browse available assets."
                  : "Try a different search, category, or price range."}
              </p>
              <button
                type="button"
                onClick={
                  totalProducts > 0 && currentPage > totalPages
                    ? () => handlePageChange(1)
                    : clearFilters
                }
                className="mt-5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {totalProducts > 0 && currentPage > totalPages
                  ? "Go to page 1"
                  : "Clear all filters"}
              </button>
            </div>
          )}

          {totalProducts > 0 ? (
            <nav
              aria-label="Pagination"
              className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-zinc-200 pt-6 sm:flex-row dark:border-zinc-800"
            >
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-white"
              >
                <ChevronLeft className="size-4" />
                Previous
              </button>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {pageNumbers.map((entry, index) =>
                  entry === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      aria-hidden="true"
                      className="px-2 text-sm text-zinc-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => handlePageChange(entry)}
                      disabled={isLoading}
                      aria-label={`Page ${entry}`}
                      aria-current={entry === currentPage ? "page" : undefined}
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        entry === currentPage
                          ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-white"
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-white"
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
  const [imageError, setImageError] = useState(false);
  const validThumbnail = isValidImageUrl(product.thumbnail) ? product.thumbnail : null;
  const showImage = Boolean(validThumbnail && !imageError);

  useEffect(() => {
    setImageError(false);
  }, [product.thumbnail]);

  const hasRating = Number(product.averageRating ?? 0) > 0;
  const rating = hasRating ? Number(product.averageRating).toFixed(1) : "New";

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        {showImage && validThumbnail ? (
          <Image
            src={validThumbnail}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <Image
            src="/product-preview-placeholder.svg"
            alt={`${product.name} preview unavailable`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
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
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug tracking-tight text-zinc-950 dark:text-zinc-50">
          {product.name}
        </h3>
        <p className="mt-1.5 line-clamp-1 text-xs text-zinc-400">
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
