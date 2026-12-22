"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SellerShell } from "@/components/seller/seller-shell";
import { getSellerEarnings, getSellerOrders } from "@/lib/orders";
import { getSellerProducts } from "@/lib/products";

export default function SellerOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ orders: 0, products: 0, earnings: 0 });

  useEffect(() => {
    void Promise.all([getSellerOrders(1, 1), getSellerProducts(1, 1), getSellerEarnings()])
      .then(([orders, products, earnings]) => setData({
        orders: orders.meta.total,
        products: products.meta.total,
        earnings: earnings.totals.netSellerEarning,
      }))
      .finally(() => setLoading(false));
  }, []);

  const money = (amount: number) => (amount / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

  return (
    <SellerShell title="Seller Overview">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        {loading ? <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin" /></div> : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["Total Orders", String(data.orders), "/seller/orders"],
                ["Active Products", String(data.products), "/seller/products"],
                ["Net Earnings", money(data.earnings), "/seller/earnings"],
              ].map(([label, value, href]) => (
                <Link key={label} href={href} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Link>
              ))}
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Link href="/seller/products/add" className="rounded-xl bg-indigo-600 p-6 text-white"><p className="font-semibold">Publish a new product</p><p className="mt-1 text-sm text-indigo-100">Create and submit a digital asset for review.</p></Link>
              <Link href="/seller/orders" className="rounded-xl border border-zinc-200 bg-white p-6"><p className="font-semibold">Review sales</p><p className="mt-1 text-sm text-zinc-500">View buyer orders and payment statuses.</p></Link>
            </div>
          </>
        )}
      </main>
    </SellerShell>
  );
}
