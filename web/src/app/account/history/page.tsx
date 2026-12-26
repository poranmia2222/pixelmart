"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { BuyerShell } from "@/components/buyer/buyer-shell";
import { getMyOrders, MAX_ORDERS_PAGE_LIMIT, type OrderDetail } from "@/lib/orders";

const money = (amount: number, currency = "usd") =>
  (amount / 100).toLocaleString("en-US", { style: "currency", currency: currency.toUpperCase() });

export default function BuyerOrderHistoryPage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const first = await getMyOrders(1, MAX_ORDERS_PAGE_LIMIT);
        if (!active) return;
        const all = [...first.items];
        // Load up to 20 pages (1000 orders) to keep the all-orders history complete
        // without exceeding the backend's 50-per-page validation limit.
        const lastPage = Math.min(first.meta.totalPages, 20);
        for (let page = 2; page <= lastPage; page += 1) {
          const next = await getMyOrders(page, MAX_ORDERS_PAGE_LIMIT);
          if (!active) return;
          all.push(...next.items);
        }
        if (active) setOrders(all);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load order history");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? orders : orders.filter((order) => order.paymentStatus === filter)),
    [orders, filter],
  );
  const paid = orders.filter((order) => ["paid", "partially_refunded"].includes(order.paymentStatus));
  const completedAmount = paid.reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <BuyerShell title="Order History">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Total Orders", String(orders.length)],
            ["Completed Payments", money(completedAmount)],
            ["Most Recent", orders[0] ? new Date(orders[0].createdAt).toLocaleDateString() : "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-zinc-500">{label}</p>
              <p className="mt-2 text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>

        <section className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="font-semibold">All Orders</h2>
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-9 rounded-lg border border-zinc-200 px-3 text-xs">
              <option value="all">All Orders</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading history...</div>
          ) : error ? (
            <p className="px-5 py-10 text-sm text-red-600">{error}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500">
                  <tr><th className="px-5 py-3">Order ID</th><th className="px-3 py-3">Items</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Details</th></tr>
                </thead>
                <tbody>
                  {filtered.map((order) => (
                    <tr key={order._id} className="border-t border-zinc-100">
                      <td className="px-5 py-4 text-xs">#{order.orderNumber}</td>
                      <td className="max-w-[260px] px-3 py-4">{order.items.map((item) => item.productName).join(", ")}</td>
                      <td className="px-3 py-4 text-xs text-zinc-600">{new Date(order.createdAt).toLocaleDateString()}</td>
                      <td className="px-3 py-4 font-medium">{money(order.totalAmount, order.currency)}</td>
                      <td className="px-3 py-4">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          order.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700" :
                          order.paymentStatus === "refunded" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                        }`}>{order.paymentStatus.replaceAll("_", " ")}</span>
                      </td>
                      <td className="px-5 py-4 text-right"><Link href={`/account/orders/${order._id}`} className="text-xs font-semibold text-indigo-600">View Details</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </BuyerShell>
  );
}
