"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, paymentStatusHint, sumNetOrderAmounts } from "@/lib/order-money";
import { getAdminOrders, MAX_ORDERS_PAGE_LIMIT, type OrderDetail } from "@/lib/orders";

type AdminPaymentOrder = OrderDetail & { buyerId?: string; sellerId?: string };

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<AdminPaymentOrder[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getAdminOrders(page, MAX_ORDERS_PAGE_LIMIT)
      .then((result) => {
        if (active) {
          setOrders(result.items);
          setTotalPages(result.meta.totalPages);
          setError("");
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load payment records");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  if (isLoading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="size-5 animate-spin text-indigo-500" /></div>;
  }

  const currency = orders[0]?.currency || "usd";
  const totals = sumNetOrderAmounts(orders);
  const nonPaid = orders.filter((order) => ["pending", "failed"].includes(order.paymentStatus)).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments &amp; Gateway Records</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Figures reflect the {orders.length} order{orders.length === 1 ? "" : "s"} shown on this page.
            Commission is 10% of net (post-refund) volume, rounded half-up in minor units.
          </p>
        </div>
        {totalPages > 1 ? (
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setIsLoading(true); setPage((v) => v - 1); }}>Previous</Button>
            <span>Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => { setIsLoading(true); setPage((v) => v + 1); }}>Next</Button>
          </div>
        ) : null}
      </div>

      {error ? <Alert variant="destructive" className="mt-4"><AlertDescription>{error}</AlertDescription></Alert> : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Processed volume</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatMoney(totals.grossPaid, currency)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Refunded</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatMoney(totals.refunded, currency)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Net volume</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatMoney(totals.netGross, currency)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Platform commission (net)</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatMoney(totals.platformFee, currency)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Unpaid / failed</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{nonPaid}</CardContent></Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader><CardTitle>Order payment records</CardTitle></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-y border-zinc-100 text-xs uppercase text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Refunded</th>
                <th className="px-5 py-3">Net commission</th>
                <th className="px-5 py-3">Payment status</th>
                <th className="px-5 py-3">Stripe Checkout Session</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const amounts = sumNetOrderAmounts([order]);
                return (
                  <tr key={order._id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-5 py-4 font-medium">{order.orderNumber}</td>
                    <td className="px-5 py-4 text-zinc-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-4">{formatMoney(order.totalAmount, order.currency)}</td>
                    <td className="px-5 py-4">{amounts.refunded > 0 ? `-${formatMoney(amounts.refunded, order.currency)}` : "—"}</td>
                    <td className="px-5 py-4">{formatMoney(amounts.platformFee, order.currency)}</td>
                    <td className="px-5 py-4">
                      <span className="capitalize">{order.paymentStatus.replaceAll("_", " ")}</span>
                      <p className="text-[11px] text-zinc-500">{paymentStatusHint(order.paymentStatus)}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-500">{order.stripeCheckoutSessionId ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
