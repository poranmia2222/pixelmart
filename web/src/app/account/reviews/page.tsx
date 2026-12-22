"use client";

import { BuyerShell } from "@/components/buyer/buyer-shell";

export default function BuyerReviewsPage() {
  return (
    <BuyerShell title="My Reviews">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-600">Manage the ratings and feedback you have shared on PixelMart.</p>
          <span className="text-xs text-zinc-500">Reviews backend unavailable</span>
        </div>
        <div className="mt-5 rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm">
          <h2 className="font-semibold">Review management is not available yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
            The repository&apos;s Phase 7 reviews module is not present, so no review records are displayed or fabricated.
          </p>
        </div>
      </main>
    </BuyerShell>
  );
}
