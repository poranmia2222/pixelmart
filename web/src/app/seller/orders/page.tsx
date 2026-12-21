"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import {
  getSellerEarnings,
  getSellerOrders,
  type OrderDetail,
  type SellerEarningsSummary,
} from "@/lib/orders";

export default function SellerOrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [earnings, setEarnings] = useState<SellerEarningsSummary | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isPending) return;
    const user = session?.user as { role?: string } | undefined;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "seller") {
      router.replace("/dashboard");
      return;
    }

    let active = true;
    void Promise.all([getSellerOrders(page), getSellerEarnings()])
      .then(([orderResult, earningsResult]) => {
        if (!active) return;
        setOrders(orderResult.items);
        setTotalPages(orderResult.meta.totalPages);
        setEarnings(earningsResult);
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load seller data"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPending, session?.user, page, router]);

  if (isPending || isLoading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </main>
    );
  }

  const currency = earnings?.currency ?? "usd";
  const money = (amount: number) =>
    (amount / 100).toLocaleString("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    });

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Seller orders</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader><CardTitle className="text-sm text-zinc-500">Total sales</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{money(earnings?.totals.grossPaidAmount ?? 0)}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-zinc-500">Paid orders</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{earnings?.paid.count ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-zinc-500">Platform commission (10%)</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">
            {money(earnings?.totals.netPlatformFee ?? 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-zinc-500">Seller earnings (90%)</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">
            {money(earnings?.totals.netSellerEarning ?? 0)}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader><CardTitle>Order history</CardTitle></CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-zinc-500">No seller orders found.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {orders.map((order) => (
                <div key={order._id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{order.orderNumber}</p>
                    <p className="text-sm text-zinc-500">{order.items[0]?.productName}</p>
                  </div>
                  <div className="text-sm sm:text-right">
                    <p className="font-medium capitalize">{order.paymentStatus.replaceAll("_", " ")}</p>
                    <p className="text-zinc-500">{money(order.totalAmount)}</p>
                    <Button asChild variant="outline" size="sm" className="mt-2">
                      <Link href={`/seller/orders/${order._id}`}>Details</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span className="text-sm text-zinc-500">Page {page} of {totalPages}</span>
          <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      ) : null}
    </main>
  );
}
