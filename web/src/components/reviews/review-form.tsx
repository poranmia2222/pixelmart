"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";

import { StarRating } from "@/components/reviews/star-rating";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  createReview,
  updateReview,
  type ReviewItem,
} from "@/lib/reviews";

interface ReviewFormProps {
  productId?: string;
  initialReview?: ReviewItem;
  onSaved: () => void;
  onCancel?: () => void;
  className?: string;
}

export function ReviewForm({
  productId,
  initialReview,
  onSaved,
  onCancel,
  className,
}: ReviewFormProps) {
  const isEdit = Boolean(initialReview);
  const [rating, setRating] = useState(initialReview?.rating ?? 0);
  const [comment, setComment] = useState(initialReview?.comment ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setError("Please choose a rating between 1 and 5 stars.");
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      setError("Review comment must be between 3 and 1000 characters.");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      if (initialReview) {
        await updateReview(initialReview._id, { rating, comment: trimmed });
      } else if (productId) {
        await createReview({ productId, rating, comment: trimmed });
      } else {
        throw new Error("A product is required to submit a review");
      }
      if (!isEdit) {
        setRating(0);
        setComment("");
      }
      toast.success(isEdit ? "Review updated." : "Review submitted.");
      onSaved();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not save review";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">
          {isEdit ? "Edit your review" : "Write a review"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-2">
            <span className="text-sm font-medium leading-none text-zinc-900 dark:text-zinc-100">
              Your rating
            </span>
            <div>
              <StarRating
                value={rating}
                onChange={setRating}
                size="lg"
                label="Select a rating from 1 to 5 stars"
              />
              {rating > 0 ? (
                <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {rating} / 5
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`comment-${initialReview?._id ?? productId ?? "new"}`}>
              Your review
            </Label>
            <textarea
              id={`comment-${initialReview?._id ?? productId ?? "new"}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Share your experience with this digital product..."
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
            />
            <p className="text-right text-xs text-zinc-400">{comment.length} / 1000</p>
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSaving ? "Saving..." : isEdit ? "Save changes" : "Submit review"}
            </Button>
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
