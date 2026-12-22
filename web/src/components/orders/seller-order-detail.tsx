"use client";

import { use, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { formatMoney, netOrderAmounts, paymentStatusHint } from "@/lib/order-money";
import { getSellerOrderDetail, type OrderDetail } from "@/lib/orders";

const formatDate = (value?: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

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

  const amounts = netOrderAmounts(order);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{order.orderNumber}</h1>
      <p className="mt-1 text-sm text-zinc-500">Created {formatDate(order.createdAt)}</p>

      <Card className="mt-8">
        <CardHeader><CardTitle>Order details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row label="Product" value={order.items.map((item) => item.productName).join(", ")} />
          <Row label="Buyer ID" value={String(order.buyerId ?? "—")} mono />
          <Row label="Payment" value={order.paymentStatus.replaceAll("_", " ")} />
          <p className="-mt-2 text-xs text-zinc-500">{paymentStatusHint(order.paymentStatus)}</p>
          <Row label="Order status" value={order.orderStatus.replaceAll("_", " ")} />
          {order.failureReason ? (
            <Row label="Failure reason" value={order.failureReason.replaceAll("_", " ")} />
          ) : null}
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Payment &amp; earnings ({order.currency.toUpperCase()})</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row label="Total charged" value={formatMoney(order.totalAmount, order.currency)} />
          <Row label="Refunded" value={amounts.refunded > 0 ? `-${formatMoney(amounts.refunded, order.currency)}` : formatMoney(0, order.currency)} />
          <Row label="Net sales" value={formatMoney(amounts.netGross, order.currency)} />
          <Row label="Platform commission (net, 10%)" value={`-${formatMoney(amounts.platformFee, order.currency)}`} />
          <Row label="Your net earning (90%)" value={formatMoney(amounts.sellerEarning, order.currency)} />
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Stripe reference &amp; timeline</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row label="Checkout Session" value={order.stripeCheckoutSessionId ?? "—"} mono />
          <Row label="Paid at" value={formatDate(order.paidAt)} />
          <Row label="Partially refunded at" value={formatDate(order.partialRefundedAt)} />
          <Row label="Refunded at" value={formatDate(order.refundedAt)} />
          <Row label="Failed at" value={formatDate(order.failedAt)} />
        </CardContent>
      </Card>
    </main>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-zinc-500">{label}</span>
      <span className={`break-all text-right ${mono ? "font-mono text-xs" : "font-medium"}`}>{value}</span>
    </div>
  );
}
