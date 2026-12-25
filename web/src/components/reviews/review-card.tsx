import Link from "next/link";

import { StarRating } from "@/components/reviews/star-rating";
import { Card, CardContent } from "@/components/ui/card";
import type { ReviewItem } from "@/lib/reviews";

interface ReviewCardProps {
  review: ReviewItem;
  showProduct?: boolean;
  showModeration?: boolean;
  actions?: React.ReactNode;
}

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export function ReviewCard({
  review,
  showProduct = false,
  showModeration = false,
  actions,
}: ReviewCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {review.reviewerName}
              </span>
              <StarRating value={review.rating} size="sm" />
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Verified purchaser
              </span>
              {review.moderationStatus === "hidden" ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  Hidden
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {formatDate(review.createdAt)}
              {review.updatedAt && review.updatedAt !== review.createdAt
                ? ` · updated ${formatDate(review.updatedAt)}`
                : ""}
            </p>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>

        {showProduct ? (
          <p className="mt-3 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {review.productSlug ? (
              <Link
                href={`/products/${encodeURIComponent(review.productSlug)}`}
                className="hover:underline"
              >
                {review.productName ?? review.productId}
              </Link>
            ) : (
              (review.productName ?? review.productId)
            )}
          </p>
        ) : null}

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          {review.comment}
        </p>

        {showModeration && review.moderationStatus === "hidden" ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <p>
              <span className="font-semibold">Reason:</span>{" "}
              {review.moderationReason || "No reason recorded"}
            </p>
            {review.moderatedAt ? (
              <p className="mt-0.5 text-amber-700 dark:text-amber-300">
                Moderated on {formatDate(review.moderatedAt)}
                {review.moderatedBy ? ` by ${review.moderatedBy}` : ""}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
