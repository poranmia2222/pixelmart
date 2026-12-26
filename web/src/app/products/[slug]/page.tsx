import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";

import { ProductReviews } from "@/components/reviews/product-reviews";
import { RelatedProducts } from "@/components/recommendations/related-products";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/orders/checkout-button";
import {
  categoryLabel,
  formatPrice,
  getProductBySlug,
  isValidImageUrl,
  productMeta,
} from "@/lib/products";

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let product = null;
  try {
    product = await getProductBySlug(slug);
  } catch {
    product = null;
  }

  if (!product) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
          404
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Product not found
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          The asset you are looking for is no longer available.
        </p>
        <Button asChild>
          <Link href="/">Back to marketplace</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Back to marketplace
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
          {isValidImageUrl(product.thumbnail) ? (
            <Image
              src={product.thumbnail}
              alt={product.name}
              width={1200}
              height={900}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center text-sm text-zinc-400">
              No preview available
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
              {categoryLabel(product)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {Number(product.averageRating ?? 0) > 0
                ? Number(product.averageRating).toFixed(1)
                : "New"}
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
            {product.name}
          </h1>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            {productMeta(product)}
          </p>

          <p className="mt-6 text-base leading-7 text-zinc-600 dark:text-zinc-300">
            {product.description ?? product.shortDescription}
          </p>

          {product.tags?.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-8 flex items-end gap-3">
            <span className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {formatPrice(product.discountPrice ?? product.price)}
            </span>
            {product.discountPrice ? (
              <span className="pb-1 text-base text-zinc-400 line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <CheckoutButton productId={product._id} className="flex-1" />
            <Button variant="outline" className="flex-1" asChild>
              <Link href="/login">Sign in to purchase</Link>
            </Button>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <span className="grid size-9 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
              {(product.seller?.name || "P").trim()[0]?.toUpperCase()}
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-zinc-400">Sold by</p>
              <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                {product.seller?.name || "PixelMart Creator"}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-zinc-400">
            Instant download · Personal & commercial licenses available
          </p>
        </div>
      </div>

      <ProductReviews productId={product._id} />
      <RelatedProducts productId={product._id} />
    </main>
  );
}

function ProductDetailSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12" aria-busy="true">
      <div className="h-5 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="aspect-[4/3] animate-pulse rounded-3xl bg-zinc-100 dark:bg-zinc-900" />
        <div>
          <div className="h-6 w-32 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-6 h-10 w-full animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-4 h-24 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
          <div className="mt-8 h-9 w-40 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
    </main>
  );
}
