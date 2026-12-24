import { Suspense } from "react";

import { ExploreCatalog } from "@/components/explore/explore-catalog";
import {
  EXPLORE_PAGE_SIZE,
  getCategories,
  getProductsPage,
  type CategoryOption,
  type PaginationMeta,
  type Product,
  type ProductSortOption,
} from "@/lib/products";

const VALID_SORTS: ProductSortOption[] = [
  "popular",
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "rating",
];

const DEFAULT_MAX_PRICE_DOLLARS = 150;

type ExploreSearchParams = {
  page?: string;
  q?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  minRating?: string;
  format?: string;
  tags?: string;
  sort?: string;
};

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return parsed;
}

function parseOptionalDollars(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.floor(parsed);
}

function parseSort(value: string | undefined): ProductSortOption {
  if (value && VALID_SORTS.includes(value as ProductSortOption)) {
    return value as ProductSortOption;
  }
  return "popular";
}

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<ExploreSearchParams>;
}) {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<ExploreSearchParams>;
}) {
  const params = await searchParams;

  const page = parsePositiveInt(params.page, 1);
  const q = params.q?.trim() ?? "";
  const category = params.category?.trim() || "all";
  const minPriceDollars = parseOptionalDollars(params.minPrice);
  const rawMaxPriceDollars = parseOptionalDollars(params.maxPrice);
  const maxPriceDollars =
    rawMaxPriceDollars !== undefined && rawMaxPriceDollars <= DEFAULT_MAX_PRICE_DOLLARS
      ? rawMaxPriceDollars
      : DEFAULT_MAX_PRICE_DOLLARS;
  const sort = parseSort(params.sort);
  const tags = params.tags?.trim() ?? "";
  const minRating =
    params.minRating && Number(params.minRating) > 0 && Number(params.minRating) <= 5
      ? Number(params.minRating)
      : 0;
  const format = params.format?.trim() ?? "";

  const [productsResult, categoriesResult] = await Promise.allSettled([
    getProductsPage({
      page,
      limit: EXPLORE_PAGE_SIZE,
      q: q || undefined,
      category: category !== "all" ? category : undefined,
      minPrice: minPriceDollars !== undefined ? minPriceDollars * 100 : undefined,
      maxPrice:
        rawMaxPriceDollars !== undefined ? rawMaxPriceDollars * 100 : undefined,
      minRating: minRating > 0 ? minRating : undefined,
      format: format || undefined,
      tags: tags || undefined,
      sort,
    }),
    getCategories(),
  ]);

  let items: Product[] = [];
  let meta: PaginationMeta = {
    page,
    limit: EXPLORE_PAGE_SIZE,
    total: 0,
    totalPages: 0,
  };
  let loadError = false;

  if (productsResult.status === "fulfilled") {
    items = productsResult.value.items;
    meta = productsResult.value.meta;
  } else {
    loadError = true;
  }

  const categories: CategoryOption[] =
    categoriesResult.status === "fulfilled" ? categoriesResult.value : [];

  return (
    <ExploreCatalog
      initialItems={items}
      initialMeta={meta}
      categories={categories}
      initialSearch={q}
      initialCategory={category}
      initialMinPrice={minPriceDollars}
      initialMaxPrice={maxPriceDollars}
      initialMaxPriceActive={rawMaxPriceDollars !== undefined}
      initialSort={sort}
      initialTags={tags}
      initialMinRating={minRating}
      initialFormats={format}
      initialLoadError={loadError}
    />
  );
}

function ExploreSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12" aria-busy="true" aria-label="Loading products">
      <div className="h-10 w-80 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-4 h-5 w-96 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
      <div className="mt-10 grid gap-8 lg:grid-cols-[240px_1fr]">
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: EXPLORE_PAGE_SIZE }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
