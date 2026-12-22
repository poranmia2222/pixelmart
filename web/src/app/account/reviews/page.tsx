"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { BuyerShell } from "@/components/buyer/buyer-shell";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewForm } from "@/components/reviews/review-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  deleteReview,
  getMyReviews,
  type PaginationMeta,
  type ReviewItem,
  type ReviewSort,
} from "@/lib/reviews";

const PAGE_SIZE = 20;

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export default function BuyerReviewsPage() {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void getMyReviews(
      { page, limit: PAGE_SIZE, sort },
      controller.signal
    )
      .then((result) => {
        setItems(result.items);
        setMeta(result.meta);
        setError("");
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setError(loadError instanceof Error ? loadError.message : "Could not load reviews");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, sort, reloadKey]);

  const handleDelete = async (reviewId: string) => {
    setActionError("");
    try {
      await deleteReview(reviewId);
      setEditingId(null);
      refresh();
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : "Could not delete review"
      );
    }
  };

  return (
    <BuyerShell title="My Reviews">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Manage the ratings and feedback you have shared on PixelMart.
          </p>
          <label className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            Sort by
            <select
              value={sort}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setSort(event.target.value as ReviewSort);
              }}
              aria-label="Sort reviews"
              className="h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </label>
        </div>

        {actionError ? (
          <Alert variant="destructive" className="mt-5">
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="mt-5 space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-20 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <Loader2 className="size-4 animate-spin" /> Loading your reviews...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                You have not written any reviews yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                After a successfully paid order, you can leave a star rating and
                feedback on the product detail page.
              </p>
            </div>
          ) : (
            items.map((review) =>
              editingId === review._id ? (
                <ReviewForm
                  key={review._id}
                  initialReview={review}
                  onSaved={() => {
                    setEditingId(null);
                    refresh();
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <ReviewCard
                  key={review._id}
                  review={review}
                  showProduct
                  actions={
                    review.moderationStatus === "visible" ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingId(review._id)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleDelete(review._id)}
                        >
                          Delete
                        </Button>
                      </>
                    ) : undefined
                  }
                />
              )
            )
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
    </BuyerShell>
  );
}
