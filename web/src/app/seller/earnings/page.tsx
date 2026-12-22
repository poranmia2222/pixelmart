"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SellerShell } from "@/components/seller/seller-shell";
import { formatMoney } from "@/lib/order-money";
import { getSellerEarnings, type SellerEarningsSummary } from "@/lib/orders";

export default function SellerEarningsPage() {
  const [earnings, setEarnings] = useState<SellerEarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getSellerEarnings()
      .then((result) => {
        if (active) {
          setEarnings(result);
          setError("");
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load earnings");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currency = earnings?.currency || "usd";
  const money = (amount: number) => formatMoney(amount, currency);

  return (
    <SellerShell title="Earnings & Payouts">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        {loading ? <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading earnings...</div> : error ? <p className="text-sm text-red-600">{error}</p> : earnings ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Metric label="Gross Sales" value={money(earnings.totals.grossPaidAmount)} sub="Paid orders before refunds" />
              <Metric label="Refunds" value={`-${money(earnings.totals.totalRefundedAmount)}`} sub="Full and partial refunds" />
              <Metric label="Platform Commission" value={money(earnings.totals.netPlatformFee)} sub="10% of net sales (half-up)" />
              <Metric label="Net Earnings" value={money(earnings.totals.netSellerEarning)} sub="90% of net sales" />
            </div>
            <p className="mt-4 rounded-lg border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-600">
              Net sales after refunds: <strong>{money(earnings.totals.netGrossAmount)}</strong> (gross sales − refunds).
              Net earnings: <strong>{money(earnings.totals.netSellerEarning)}</strong> (net sales − platform commission).
              Pending and failed orders are excluded from settled totals.
            </p>
            <section className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-100 px-5 py-4"><h2 className="font-semibold">Earnings by Payment Status</h2></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Orders</th>
                      <th className="px-3 py-3 font-semibold">Gross</th>
                      <th className="px-3 py-3 font-semibold">Refunded</th>
                      <th className="px-5 py-3 text-right font-semibold">Net Seller Earning</th>
                    </tr>
                  </thead>
                  <tbody>
                    <Row label="Paid" count={earnings.paid.count} gross={earnings.paid.grossAmount} refunded={0} earning={earnings.paid.sellerEarning} money={money} />
                    <Row label="Partially refunded" count={earnings.partiallyRefunded.count} gross={earnings.partiallyRefunded.grossAmount} refunded={earnings.partiallyRefunded.refundedAmount} earning={earnings.partiallyRefunded.netSellerEarning} money={money} />
                    <Row label="Refunded" count={earnings.refunded.count} gross={earnings.refunded.grossAmount} refunded={earnings.refunded.refundedAmount} earning={0} money={money} />
                    <Row label="Pending (unsettled)" count={earnings.pending.count} gross={earnings.pending.grossAmount} refunded={0} earning={0} money={money} muted />
                    <Row label="Failed" count={earnings.failed.count} gross={earnings.failed.grossAmount} refunded={0} earning={0} money={money} muted />
                  </tbody>
                  <tfoot className="border-t border-zinc-200 bg-zinc-50 font-semibold">
                    <tr>
                      <td className="px-5 py-3">Total ({earnings.totalOrders} orders)</td>
                      <td className="px-3 py-3">{earnings.totalOrders}</td>
                      <td className="px-3 py-3">{money(earnings.totals.grossPaidAmount)}</td>
                      <td className="px-3 py-3">{money(earnings.totals.totalRefundedAmount)}</td>
                      <td className="px-5 py-3 text-right">{money(earnings.totals.netSellerEarning)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
                Total gross reflects ever-paid orders only (pending and failed excluded). Partial refunds re-split the remaining order amount 10%/90%.
              </p>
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

function Row({
  label,
  count,
  gross,
  refunded,
  earning,
  money,
  muted = false,
}: {
  label: string;
  count: number;
  gross: number;
  refunded: number;
  earning: number;
  money: (amount: number) => string;
  muted?: boolean;
}) {
  return (
    <tr className={`border-t border-zinc-100 ${muted ? "text-zinc-500" : ""}`}>
      <td className="px-5 py-3 font-medium">{label}</td>
      <td className="px-3 py-3">{count}</td>
      <td className="px-3 py-3">{money(gross)}</td>
      <td className="px-3 py-3">{refunded > 0 ? `-${money(refunded)}` : "—"}</td>
      <td className="px-5 py-3 text-right font-medium">{money(earning)}</td>
    </tr>
  );
}
