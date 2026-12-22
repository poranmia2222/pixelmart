"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewForm } from "@/components/reviews/review-form";
import { ReviewSummary } from "@/components/reviews/review-summary";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import {
  deleteReview,
  getMyReviews,
  getProductReviews,
  type PaginationMeta,
  type RatingSummary,
  type ReviewItem,
  type ReviewSort,
} from "@/lib/reviews";

const PAGE_SIZE = 10;

const EMPTY_SUMMARY: RatingSummary = {
  averageRating: 0,
  totalReviews: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export function ProductReviews({ productId }: { productId: string }) {
  const { data: session, isPending: authPending } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isBuyer = role === "buyer";

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [summary, setSummary] = useState<RatingSummary>(EMPTY_SUMMARY);
  const [myReview, setMyReview] = useState<ReviewItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void getProductReviews(
      productId,
      { page, limit: PAGE_SIZE, sort },
      controller.signal
    )
      .then((result) => {
        setItems(result.items);
        setMeta(result.meta);
        setSummary(result.summary ?? EMPTY_SUMMARY);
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
  }, [productId, page, sort, reloadKey]);

  useEffect(() => {
    if (!isBuyer) return;
    const controller = new AbortController();
    void getMyReviews({ productId, page: 1, limit: 1 }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setMyReview(result.items[0] ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMyReview(null);
      });

    return () => controller.abort();
  }, [isBuyer, productId, reloadKey]);

  const handleDelete = async (reviewId: string) => {
    setActionError("");
    try {
      await deleteReview(reviewId);
      setEditing(false);
      refresh();
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : "Could not delete review"
      );
    }
  };

  return (
    <section className="mt-14 border-t border-zinc-200 pt-10 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Customer Reviews
        </h2>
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

      <div className="mt-6">
        <ReviewSummary summary={summary} />
      </div>

      {actionError ? (
        <Alert variant="destructive" className="mt-5">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      {!authPending && isBuyer ? (
        <div className="mt-6">
          {myReview && myReview.moderationStatus === "hidden" ? (
            <Alert>
              <AlertDescription>
                Your review is currently hidden by moderation and cannot be edited
                or deleted.
              </AlertDescription>
            </Alert>
          ) : editing && myReview ? (
            <ReviewForm
              initialReview={myReview}
              onSaved={() => {
                setEditing(false);
                refresh();
              }}
              onCancel={() => setEditing(false)}
            />
          ) : myReview ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              You have already reviewed this product. Use the Edit or Delete action on
              your review below.
            </p>
          ) : (
            <div className="space-y-2">
              <ReviewForm productId={productId} onSaved={refresh} />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Only buyers with a successfully paid order for this product can submit
                a review (one review per product).
              </p>
            </div>
          )}
        </div>
      ) : null}

      <div className="mt-8 space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500">
            <Loader2 className="size-4 animate-spin" /> Loading reviews...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              No reviews yet
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Verified buyers who purchase this product can share their feedback here.
            </p>
          </div>
        ) : (
          items.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              actions={
                isBuyer && myReview?._id === review._id && myReview.moderationStatus === "visible" && !editing ? (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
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
    </section>
  );
}
