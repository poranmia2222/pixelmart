"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SellerShell } from "@/components/seller/seller-shell";
import { getSellerEarnings, type SellerEarningsSummary } from "@/lib/orders";

export default function SellerEarningsPage() {
  const [earnings, setEarnings] = useState<SellerEarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void getSellerEarnings()
      .then(setEarnings)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load earnings"))
      .finally(() => setLoading(false));
  }, []);

  const currency = earnings?.currency || "usd";
  const money = (amount: number) => (amount / 100).toLocaleString("en-US", { style: "currency", currency: currency.toUpperCase() });

  return (
    <SellerShell title="Earnings & Payouts">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        {loading ? <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading earnings...</div> : error ? <p className="text-sm text-red-600">{error}</p> : earnings ? (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Metric label="Gross Sales" value={money(earnings.totals.grossPaidAmount)} sub="All paid marketplace sales" />
              <Metric label="Platform Commission" value={`-${money(earnings.totals.netPlatformFee)}`} sub="Net commission from paid orders" />
              <Metric label="Net Earnings" value={money(earnings.totals.netSellerEarning)} sub="Available seller earnings" />
            </div>
            <section className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-100 px-5 py-4"><h2 className="font-semibold">Earnings Summary</h2></div>
              <div className="grid gap-px bg-zinc-100 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Paid", earnings.paid.count, earnings.paid.grossAmount],
                  ["Pending", earnings.pending.count, earnings.pending.grossAmount],
                  ["Refunded", earnings.refunded.count, earnings.refunded.grossAmount],
                  ["Partially refunded", earnings.partiallyRefunded.count, earnings.partiallyRefunded.grossAmount],
                ].map(([label, count, amount]) => (
                  <div key={String(label)} className="bg-white p-5"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-xl font-semibold">{money(Number(amount))}</p><p className="mt-1 text-xs text-zinc-500">{count} orders</p></div>
                ))}
              </div>
            </section>
          </>
        ) : null}
      </main>
    </SellerShell>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-zinc-500">{sub}</p></div>;
}
