"use client";

import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  label?: string;
  disabled?: boolean;
  className?: string;
}

const sizeClass = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-6",
};

export function StarRating({
  value,
  onChange,
  size = "md",
  label,
  disabled = false,
  className,
}: StarRatingProps) {
  const interactive = typeof onChange === "function" && !disabled;

  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      role={interactive ? "radiogroup" : "img"}
      aria-label={label ?? `${value} out of 5 stars`}
    >
      {([1, 2, 3, 4, 5] as const).map((star) => {
        const filled = star <= Math.round(value);
        const icon = (
          <Star
            className={cn(
              sizeClass[size],
              filled
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-zinc-300 dark:text-zinc-600"
            )}
          />
        );

        if (!interactive) {
          return <span key={star} aria-hidden="true">{icon}</span>;
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={Math.round(value) === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            disabled={disabled}
            onClick={() => onChange(star)}
            className="rounded p-0.5 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {icon}
          </button>
        );
      })}
    </div>
  );
}
