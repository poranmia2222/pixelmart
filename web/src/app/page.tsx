import { Suspense } from "react";

import { InfoSections } from "@/components/home/info-sections";
import { MarketplaceShowcase } from "@/components/home/marketplace-showcase";
import { SiteFooter } from "@/components/home/site-footer";
import { getProducts, type Product } from "@/lib/products";

export default function Home() {
  return (
    <main className="flex flex-col">
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
      <InfoSections />
      <SiteFooter />
    </main>
  );
}

async function HomeContent() {
  let products: Product[] = [];
  let loadError = false;

  try {
    products = await getProducts();
  } catch {
    loadError = true;
  }

  return <MarketplaceShowcase products={products} loadError={loadError} />;
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading marketplace">
      <section className="border-b border-zinc-200 px-6 py-20 dark:border-zinc-800">
        <div className="mx-auto max-w-6xl">
          <div className="h-6 w-80 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-8 h-14 w-full max-w-2xl animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-4 h-14 w-full max-w-xl animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-8 h-14 w-full max-w-xl animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-9 h-10 w-64 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      </section>
    </div>
  );
}
