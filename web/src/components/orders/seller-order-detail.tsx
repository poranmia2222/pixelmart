"use client";

import { use, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { getSellerOrderDetail, type OrderDetail } from "@/lib/orders";

export function SellerOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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
    void getSellerOrderDetail(id)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load order"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPending, session?.user, id, router]);

  if (isPending || isLoading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }
  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
      </main>
    );
  }
  if (!order) return null;

  const item = order.items[0];
  const currency = order.currency.toUpperCase();
  const money = (amount: number) =>
    (amount / 100).toLocaleString("en-US", { style: "currency", currency });

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{order.orderNumber}</h1>
      <Card className="mt-8">
        <CardHeader><CardTitle>Order details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <div className="flex justify-between gap-4"><span className="text-zinc-500">Product</span><span>{item?.productName ?? "—"}</span></div>
          <div className="flex justify-between gap-4"><span className="text-zinc-500">Payment</span><span className="capitalize">{order.paymentStatus.replaceAll("_", " ")}</span></div>
          <div className="flex justify-between gap-4"><span className="text-zinc-500">Order status</span><span className="capitalize">{order.orderStatus}</span></div>
          <div className="flex justify-between gap-4"><span className="text-zinc-500">Total</span><span className="font-medium">{money(order.totalAmount)}</span></div>
        </CardContent>
      </Card>
    </main>
  );
}
