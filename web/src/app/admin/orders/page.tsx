"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { getAdminOrders, type OrderDetail } from "@/lib/orders";

type AdminOrder = OrderDetail & { buyerId?: string; sellerId?: string };

export default function AdminOrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isPending) return;
    const user = session?.user as { role?: string } | undefined;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/dashboard");
      return;
    }

    let active = true;
    void getAdminOrders(page, 20, {
      paymentStatus: paymentStatus || undefined,
      status: orderStatus || undefined,
    })
      .then((result) => {
        if (!active) return;
        setOrders(result.items);
        setTotalPages(result.meta.totalPages);
        setError("");
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load orders"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPending, session?.user, page, paymentStatus, orderStatus, router]);

  if (isPending) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Admin orders</h1>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <select
          value={paymentStatus}
          onChange={(event) => {
            setIsLoading(true);
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          aria-label="Payment status"
        >
          <option value="">All payment statuses</option>
          {["pending", "paid", "partially_refunded", "failed", "refunded"].map((value) => (
            <option key={value} value={value}>{value.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select
          value={orderStatus}
          onChange={(event) => {
            setIsLoading(true);
            setOrderStatus(event.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          aria-label="Order status"
        >
          <option value="">All order statuses</option>
          {["pending", "completed", "cancelled", "refunded"].map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" /> Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <Card className="mt-8"><CardContent className="py-12 text-center text-sm text-zinc-500">No orders match these filters.</CardContent></Card>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <Card key={order._id}>
              <CardHeader><CardTitle className="text-base">{order.orderNumber}</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <dl className="grid gap-1 text-sm">
                  <div><dt className="text-zinc-500">Buyer</dt><dd>{order.buyerId}</dd></div>
                  <div><dt className="text-zinc-500">Seller</dt><dd>{order.sellerId}</dd></div>
                  <div><dt className="text-zinc-500">Payment / order</dt><dd className="font-medium capitalize">{order.paymentStatus.replaceAll("_", " ")} / {order.orderStatus}</dd></div>
                </dl>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/orders/${order._id}`}>Details</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-between">
          <Button variant="outline" disabled={page <= 1} onClick={() => { setIsLoading(true); setPage((v) => v - 1); }}>Previous</Button>
          <span className="text-sm text-zinc-500">Page {page} of {totalPages}</span>
          <Button variant="outline" disabled={page >= totalPages} onClick={() => { setIsLoading(true); setPage((v) => v + 1); }}>Next</Button>
        </div>
      ) : null}
    </main>
  );
}
