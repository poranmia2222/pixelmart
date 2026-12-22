"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { ReviewCard } from "@/components/reviews/review-card";
import { StarRating } from "@/components/reviews/star-rating";
import { SellerShell } from "@/components/seller/seller-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  getSellerReviews,
  type PaginationMeta,
  type ReviewItem,
  type ReviewSort,
  type SellerProductRating,
} from "@/lib/reviews";

const PAGE_SIZE = 20;

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export default function SellerReviewsPage() {
  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [products, setProducts] = useState<SellerProductRating[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void getSellerReviews(
      {
        page,
        limit: PAGE_SIZE,
        productId: productId || undefined,
        rating: rating ? Number(rating) : undefined,
        sort,
      },
      controller.signal
    )
      .then((result) => {
        setItems(result.items);
        setProducts(result.products ?? []);
        setMeta(result.meta);
        setError("");
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error ? loadError.message : "Could not load reviews"
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, productId, rating, sort]);

  const totalVisibleReviews = products.reduce(
    (sum, product) => sum + product.totalReviews,
    0
  );
  const weightedRating = totalVisibleReviews
    ? Math.round(
        (products.reduce(
          (sum, product) =>
            sum + product.averageRating * product.totalReviews,
          0
        ) /
          totalVisibleReviews) *
          10
      ) / 10
    : 0;
  const reviewedProducts = products.filter((product) => product.totalReviews > 0).length;

  return (
    <SellerShell title="Customer Reviews">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Read-only feedback from verified buyers across your products.
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Sellers cannot edit or delete customer reviews.
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Overall Average</p>
            <div className="mt-2 flex items-center gap-2">
              <p className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                {totalVisibleReviews ? weightedRating.toFixed(1) : "—"}
              </p>
              <StarRating value={weightedRating} size="sm" />
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Reviews</p>
            <p className="mt-2 text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
              {totalVisibleReviews}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Products Reviewed</p>
            <p className="mt-2 text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
              {reviewedProducts} / {products.length}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <label className="flex flex-1 flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Product
            <select
              value={productId}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setProductId(event.target.value);
              }}
              className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">All my products</option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.name} ({product.totalReviews} ·{" "}
                  {product.totalReviews ? product.averageRating.toFixed(1) : "New"})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Rating
            <select
              value={rating}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setRating(event.target.value);
              }}
              className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">All ratings</option>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} star{value === 1 ? "" : "s"}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Sort
            <select
              value={sort}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setSort(event.target.value as ReviewSort);
              }}
              className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </label>
        </div>

        <div className="mt-5 space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-20 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <Loader2 className="size-4 animate-spin" /> Loading customer reviews...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                No customer reviews found
              </h2>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                Visible reviews for your products will appear here.
              </p>
            </div>
          ) : (
            items.map((review) => (
              <ReviewCard key={review._id} review={review} showProduct />
            ))
          )}
        </div>

        {meta.totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Page {meta.page} of {meta.totalPages} ({meta.total} review
              {meta.total === 1 ? "" : "s"})
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => {
                  setLoading(true);
                  setPage((value) => Math.max(1, value - 1));
                }}
              >
                <ChevronLeft className="size-4" /> Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= meta.totalPages || loading}
                onClick={() => {
                  setLoading(true);
                  setPage((value) => Math.min(meta.totalPages, value + 1));
                }}
              >
                Next <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </main>
    </SellerShell>
  );
}
