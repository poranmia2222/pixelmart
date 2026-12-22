import { Card, CardContent } from "@/components/ui/card";
import { StarRating } from "@/components/reviews/star-rating";
import type { RatingSummary } from "@/lib/reviews";

const RATINGS = [5, 4, 3, 2, 1] as const;

export function ReviewSummary({ summary }: { summary: RatingSummary }) {
  return (
    <Card>
      <CardContent className="grid gap-6 p-6 sm:grid-cols-[220px_1fr] sm:items-center">
        <div className="flex flex-col items-center justify-center gap-1 border-b border-zinc-100 pb-5 sm:border-b-0 sm:border-r sm:pb-0 dark:border-zinc-800">
          <span className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : "—"}
          </span>
          <StarRating value={summary.averageRating} size="md" />
          <span className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {summary.totalReviews === 0
              ? "No reviews yet"
              : `Based on ${summary.totalReviews} review${summary.totalReviews === 1 ? "" : "s"}`}
          </span>
        </div>

        <div className="space-y-2.5">
          {RATINGS.map((rating) => {
            const count = summary.distribution?.[rating] ?? 0;
            const percent = summary.totalReviews
              ? Math.round((count / summary.totalReviews) * 100)
              : 0;
            return (
              <div key={rating} className="flex items-center gap-3 text-xs">
                <span className="w-10 shrink-0 text-zinc-600 dark:text-zinc-300">
                  {rating} star
                </span>
                <div
                  className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right tabular-nums text-zinc-500 dark:text-zinc-400">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
