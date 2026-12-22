"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";

import { ReviewCard } from "@/components/reviews/review-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/lib/auth-client";
import {
  adminDeleteReview,
  getAdminReviewDetail,
  getAdminReviews,
  hideReview,
  restoreReview,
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

export default function AdminReviewsPage() {
  const router = useRouter();
  const { data: session, isPending: authPending } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const [moderationStatus, setModerationStatus] = useState("");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [selected, setSelected] = useState<ReviewItem | null>(null);
  const [hideTargetId, setHideTargetId] = useState<string | null>(null);
  const [hideReason, setHideReason] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (authPending) return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }
    if (role !== "admin") {
      router.replace("/dashboard");
    }
  }, [authPending, session, role, router]);

  useEffect(() => {
    if (role !== "admin") return;
    const controller = new AbortController();
    void getAdminReviews(
      {
        page,
        limit: PAGE_SIZE,
        q: appliedQ || undefined,
        productId: productId || undefined,
        rating: rating ? Number(rating) : undefined,
        moderationStatus: moderationStatus
          ? (moderationStatus as "visible" | "hidden")
          : undefined,
        sort,
      },
      controller.signal
    )
      .then((result) => {
        setItems(result.items);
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
  }, [role, page, appliedQ, productId, rating, moderationStatus, sort, reloadKey]);

  const openDetails = async (reviewId: string) => {
    setActionError("");
    try {
      setSelected(await getAdminReviewDetail(reviewId));
    } catch (detailError) {
      setActionError(
        detailError instanceof Error ? detailError.message : "Could not load review details"
      );
    }
  };

  const runHide = async (reviewId: string) => {
    const reason = hideReason.trim();
    if (reason.length < 3 || reason.length > 300) {
      setActionError("Moderation reason must be between 3 and 300 characters.");
      return;
    }
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const result = await hideReview(reviewId, reason);
      if (selected?._id === reviewId) setSelected(result.review);
      setHideTargetId(null);
      setHideReason("");
      setActionMessage("Review hidden and product rating updated.");
      refresh();
    } catch (hideError) {
      setActionError(hideError instanceof Error ? hideError.message : "Could not hide review");
    } finally {
      setBusy(false);
    }
  };

  const runRestore = async (reviewId: string) => {
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const result = await restoreReview(reviewId);
      if (selected?._id === reviewId) setSelected(result.review);
      setActionMessage("Review restored and product rating updated.");
      refresh();
    } catch (restoreError) {
      setActionError(
        restoreError instanceof Error ? restoreError.message : "Could not restore review"
      );
    } finally {
      setBusy(false);
    }
  };

  const runDelete = async (reviewId: string) => {
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await adminDeleteReview(reviewId);
      if (selected?._id === reviewId) setSelected(null);
      setConfirmDeleteId(null);
      setActionMessage("Review permanently removed and product rating updated.");
      refresh();
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : "Could not remove review"
      );
    } finally {
      setBusy(false);
    }
  };

  const resetFilters = () => {
    setLoading(true);
    setQ("");
    setAppliedQ("");
    setProductId("");
    setRating("");
    setModerationStatus("");
    setSort("newest");
    setPage(1);
  };

  if (authPending || role !== "admin") {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Reviews Management</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Search, inspect, hide with reason, restore, or permanently remove buyer reviews.
          </p>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {meta.total} review{meta.total === 1 ? "" : "s"} matching filters
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setPage(1);
            setAppliedQ(q.trim());
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search comment, reviewer name, or buyer ID..."
              className="pl-9"
            />
          </label>
          <Button type="submit" variant="outline">Search</Button>
          <Button type="button" variant="ghost" onClick={resetFilters}>
            Reset
          </Button>
        </form>

        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Product ID
            <Input
              value={productId}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setProductId(event.target.value);
              }}
              placeholder="24-char MongoDB ID"
              className="h-10 w-64 font-mono text-xs"
            />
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
            Status
            <select
              value={moderationStatus}
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setModerationStatus(event.target.value);
              }}
              className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">All statuses</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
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
      </div>

      {actionError ? (
        <Alert variant="destructive" className="mt-5">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}
      {actionMessage ? (
        <Alert className="mt-5">
          <AlertDescription>{actionMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-20 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <Loader2 className="size-4 animate-spin" /> Loading reviews...
            </div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="py-14 text-center text-sm text-zinc-500">
                No reviews match these filters.
              </CardContent>
            </Card>
          ) : (
            items.map((review) => (
              <div key={review._id} className="space-y-3">
                <ReviewCard
                  review={review}
                  showProduct
                  showModeration
                  actions={
                    <>
                      <Button size="sm" variant="outline" onClick={() => void openDetails(review._id)}>
                        Details
                      </Button>
                      {review.moderationStatus === "visible" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setHideTargetId(review._id);
                            setHideReason("");
                          }}
                        >
                          Hide
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void runRestore(review._id)}
                        >
                          Restore
                        </Button>
                      )}
                      {confirmDeleteId === review._id ? (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => void runDelete(review._id)}
                          >
                            Confirm remove
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(review._id)}
                        >
                          Remove
                        </Button>
                      )}
                    </>
                  }
                />

                {hideTargetId === review._id ? (
                  <Card className="border-amber-300 dark:border-amber-900">
                    <CardContent className="space-y-3 p-4">
                      <Label htmlFor={`hide-reason-${review._id}`}>
                        Moderation reason (required)
                      </Label>
                      <Input
                        id={`hide-reason-${review._id}`}
                        value={hideReason}
                        onChange={(event) => setHideReason(event.target.value)}
                        maxLength={300}
                        placeholder="Explain why this review is being hidden..."
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => void runHide(review._id)}
                        >
                          Confirm hide
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setHideTargetId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : null}
              </div>
            ))
          )}
        </div>

        <aside>
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <CardTitle className="text-base">Review details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {selected ? (
                <>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Review ID</p>
                    <p className="break-all font-mono text-xs">{selected._id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Reviewer</p>
                    <p className="font-medium">{selected.reviewerName}</p>
                    <p className="break-all font-mono text-xs text-zinc-500">
                      {selected.buyerId}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Product</p>
                    <p className="font-medium">{selected.productName ?? selected.productId}</p>
                    <p className="break-all font-mono text-xs text-zinc-500">
                      {selected.productId}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Order ID</p>
                    <p className="break-all font-mono text-xs">{selected.orderId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Comment</p>
                    <p className="mt-1 whitespace-pre-wrap break-words rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                      {selected.comment}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Moderation</p>
                    <p className="font-medium">{selected.moderationStatus}</p>
                    {selected.moderationReason ? (
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                        {selected.moderationReason}
                      </p>
                    ) : null}
                    {selected.moderatedBy ? (
                      <p className="mt-1 break-all font-mono text-xs text-zinc-500">
                        by {selected.moderatedBy}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Select <span className="font-medium">Details</span> on a review to
                  inspect its full record and moderation history.
                </p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      {meta.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Page {meta.page} of {meta.totalPages}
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
  );
}
