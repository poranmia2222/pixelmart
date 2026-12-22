"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SellerShell } from "@/components/seller/seller-shell";
import { formatMoney, sumNetOrderAmounts } from "@/lib/order-money";
import { getSellerOrders, MAX_ORDERS_PAGE_LIMIT, type OrderDetail } from "@/lib/orders";

export default function SellerSalesPage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    void getSellerOrders(page, MAX_ORDERS_PAGE_LIMIT)
      .then((result) => {
        if (active) {
          setOrders(result.items);
          setTotalPages(result.meta.totalPages);
          setError("");
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load sales");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  const filtered = filter === "all" ? orders : orders.filter((order) => order.paymentStatus === filter);
  const currency = orders[0]?.currency || "usd";
  const totals = sumNetOrderAmounts(orders);
  const settledOrders = orders.filter((order) =>
    ["paid", "partially_refunded", "refunded"].includes(order.paymentStatus)
  );
  const refundedOrders = orders.filter((order) =>
    ["partially_refunded", "refunded"].includes(order.paymentStatus)
  ).length;
  const refundRate = settledOrders.length
    ? ((refundedOrders / settledOrders.length) * 100).toFixed(1)
    : "0.0";

  return (
    <SellerShell title="Sales & Orders">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Metric label="Orders" value={String(orders.length)} />
          <Metric label="Net Sales" value={formatMoney(totals.netGross, currency)} />
          <Metric label="Your Net Earnings" value={formatMoney(totals.sellerEarning, currency)} />
          <Metric label="Refund Rate" value={`${refundRate}%`} />
        </div>
        <section className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
            <div>
              <h2 className="font-semibold">Customer Orders</h2>
              <p className="text-xs text-zinc-500">Net sales and earnings exclude refunds; pending and failed orders are not settled.</p>
            </div>
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-9 rounded-lg border border-zinc-200 px-3 text-xs">
              <option value="all">All Statuses</option>
              {["pending", "paid", "partially_refunded", "failed", "refunded"].map((status) => (
                <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
              ))}
            </select>
          </div>
          {loading ? <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading sales...</div> : error ? <p className="px-5 py-10 text-sm text-red-600">{error}</p> : filtered.length === 0 ? (
            <p className="px-5 py-16 text-center text-sm text-zinc-500">No orders match this filter.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500"><tr><th className="px-5 py-3">Order ID</th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Buyer ID</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Refunded</th><th className="px-3 py-3">Net earning</th><th className="px-5 py-3">Payment Status</th></tr></thead>
                <tbody>
                  {filtered.map((order) => {
                    const amounts = sumNetOrderAmounts([order]);
                    return (
                      <tr key={order._id} className="border-t border-zinc-100">
                        <td className="px-5 py-4 text-xs"><Link href={`/seller/orders/${order._id}`} className="font-semibold text-indigo-600 hover:underline">#{order.orderNumber}</Link></td>
                        <td className="px-3 py-4">{order.items.map((item) => item.productName).join(", ")}</td>
                        <td className="px-3 py-4 font-mono text-xs text-zinc-600" title={order.buyerId}>{order.buyerId}</td>
                        <td className="px-3 py-4 text-xs text-zinc-600">{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td className="px-3 py-4 font-medium">{formatMoney(order.totalAmount, order.currency)}</td>
                        <td className="px-3 py-4 text-zinc-600">{amounts.refunded > 0 ? `-${formatMoney(amounts.refunded, order.currency)}` : "—"}</td>
                        <td className="px-3 py-4 font-medium">{formatMoney(amounts.sellerEarning, order.currency)}</td>
                        <td className="px-5 py-4"><Status status={order.paymentStatus} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
              <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((v) => v - 1); }} className="rounded-md border border-zinc-200 px-3 py-1.5 disabled:opacity-50">Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button type="button" disabled={page >= totalPages || loading} onClick={() => { setLoading(true); setPage((v) => v + 1); }} className="rounded-md border border-zinc-200 px-3 py-1.5 disabled:opacity-50">Next</button>
            </div>
          ) : null}
        </section>
      </main>
    </SellerShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>;
}

function Status({ status }: { status: string }) {
  const style = status === "paid" ? "bg-emerald-50 text-emerald-700" :
    status === "partially_refunded" ? "bg-amber-50 text-amber-700" :
    status === "refunded" || status === "failed" ? "bg-red-50 text-red-700" :
    "bg-amber-50 text-amber-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{status.replaceAll("_", " ")}</span>;
}
