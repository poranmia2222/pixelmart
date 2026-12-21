"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminOrders } from "@/lib/orders";

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Array<{ _id: string; orderNumber: string; totalAmount: number; paymentStatus: string; createdAt: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void getAdminOrders(1, 50)
      .then((result) => {
        if (active) setOrders(result.items as typeof orders);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="size-5 animate-spin text-indigo-500" /></div>;
  }

  const paid = orders.filter((order) => order.paymentStatus === "paid" || order.paymentStatus === "partially_refunded");
  const gross = paid.reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Payments &amp; Gateway Records</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Processed volume</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">${(gross / 100).toFixed(2)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Platform commission (10%)</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">${(gross * 0.1 / 100).toFixed(2)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-zinc-500">Non-paid / disputed</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{orders.filter((order) => ["pending", "failed", "refunded"].includes(order.paymentStatus)).length}</CardContent></Card>
      </div>
      <Card className="mt-6 overflow-hidden">
        <CardHeader><CardTitle>Order payment records</CardTitle></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-y border-zinc-100 text-xs uppercase text-zinc-500 dark:border-zinc-800">
              <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Payment status</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="px-5 py-4 font-medium">{order.orderNumber}</td>
                  <td className="px-5 py-4 text-zinc-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—"}</td>
                  <td className="px-5 py-4">${(order.totalAmount / 100).toFixed(2)}</td>
                  <td className="px-5 py-4 capitalize">{order.paymentStatus.replaceAll("_", " ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
