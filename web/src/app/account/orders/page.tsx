"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";

import { BuyerShell } from "@/components/buyer/buyer-shell";
import { getMyOrders, type OrderDetail } from "@/lib/orders";

const money = (amount: number, currency = "usd") =>
  (amount / 100).toLocaleString("en-US", { style: "currency", currency: currency.toUpperCase() });

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void getMyOrders(1, 100)
      .then((result) => setOrders(result.items))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load purchases"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return orders;
    return orders.filter((order) =>
      [order.orderNumber, ...order.items.map((item) => item.productName)]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [orders, query]);

  const total = orders.reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <BuyerShell title="My Purchases">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by product or order ID..."
              className="h-10 w-full rounded-lg border border-zinc-200 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <Link href="/account/downloads" className="grid h-10 place-items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white">
            <Download className="mr-2 inline size-4" /> Go to Downloads
          </Link>
        </div>

        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="font-semibold">Purchased Products ({filtered.length})</h2>
            <p className="text-xs text-zinc-500">Total: {money(total)}</p>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading purchases...</div>
          ) : error ? (
            <p className="px-5 py-10 text-sm text-red-600">{error}</p>
          ) : filtered.length === 0 ? (
            <p className="px-5 py-16 text-center text-sm text-zinc-500">No purchases match your search.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-3 py-3 font-semibold">Order ID</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 font-semibold">Price</th>
                    <th className="px-3 py-3 font-semibold">Payment Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.flatMap((order) =>
                    order.items.map((item, index) => (
                      <tr key={`${order._id}-${item.productId}-${index}`} className="border-t border-zinc-100">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {item.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.thumbnail} alt="" className="size-11 rounded-md object-cover" />
                            ) : (
                              <span className="grid size-11 place-items-center rounded-md bg-indigo-50 text-indigo-600">P</span>
                            )}
                            <div>
                              <p className="font-medium">{item.productName}</p>
                              <p className="text-xs text-zinc-500">{order.items.length > 1 ? `${order.items.length} items in order` : "Digital purchase"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4 text-xs">#{order.orderNumber}</td>
                        <td className="px-3 py-4 text-xs text-zinc-600">{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td className="px-3 py-4 font-medium">{money(item.price, order.currency)}</td>
                        <td className="px-3 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            order.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700" :
                            order.paymentStatus === "refunded" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                          }`}>
                            {order.paymentStatus.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {["paid", "partially_refunded"].includes(order.paymentStatus) ? (
                            <Link href={`/account/orders/${order._id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                              <Download className="size-3.5" /> Download
                            </Link>
                          ) : (
                            <Link href={`/account/orders/${order._id}`} className="text-xs text-zinc-500">Details</Link>
                          )}
                        </td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </BuyerShell>
  );
}
