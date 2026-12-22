"use client";

import { SellerShell } from "@/components/seller/seller-shell";

export default function SellerReviewsPage() {
  return (
    <SellerShell title="Customer Reviews">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="grid gap-4 md:grid-cols-3">
          {["Average Rating", "Total Reviews", "Positive Feedback"].map((label) => (
            <div key={label} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-2xl font-semibold">—</p></div>
          ))}
        </div>
        <section className="mt-5 rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm">
          <h2 className="font-semibold">Customer reviews are not available yet</h2>
          <p className="mt-2 text-sm text-zinc-500">The repository has no reviews backend module, so this page does not fabricate review records or ratings.</p>
        </section>
      </main>
    </SellerShell>
  );
}
