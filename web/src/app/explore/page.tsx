import { Suspense } from "react";

import { ExploreCatalog } from "@/components/explore/explore-catalog";
import { getProducts, type Product } from "@/lib/products";

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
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
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;

  let products: Product[] = [];
  let loadError = false;

  try {
    products = await getProducts();
  } catch {
    loadError = true;
  }

  return (
    <ExploreCatalog
      products={products}
      initialCategory={category ?? "All products"}
      loadError={loadError}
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
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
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
