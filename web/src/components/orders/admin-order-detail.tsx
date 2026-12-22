"use client";

import { use, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { formatMoney, netOrderAmounts, paymentStatusHint } from "@/lib/order-money";
import { getAdminOrderDetail, type OrderDetail } from "@/lib/orders";

type AdminOrder = OrderDetail & { buyerId?: string; sellerId?: string };

const formatDate = (value?: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

export function AdminOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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
    void getAdminOrderDetail(id)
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
          <Row label="Buyer ID" value={order.buyerId ?? "—"} mono />
          <Row label="Seller ID" value={order.sellerId ?? "—"} mono />
          <Row label="Payment" value={order.paymentStatus.replaceAll("_", " ")} />
          <p className="-mt-2 text-xs text-zinc-500">{paymentStatusHint(order.paymentStatus)}</p>
          <Row label="Order status" value={order.orderStatus.replaceAll("_", " ")} />
          {order.failureReason ? (
            <Row label="Failure reason" value={order.failureReason.replaceAll("_", " ")} />
          ) : null}
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Items</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {order.items.map((item, index) => (
            <div key={`${item.productId}-${index}`} className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 last:border-b-0 last:pb-0 dark:border-zinc-800">
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="text-xs text-zinc-500">Qty {item.quantity} · {item.productSlug}</p>
              </div>
              <span className="font-medium">{formatMoney(item.price, order.currency)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Payment &amp; settlement ({order.currency.toUpperCase()})</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row label="Total charged" value={formatMoney(order.totalAmount, order.currency)} />
          <Row label="Refunded" value={amounts.refunded > 0 ? `-${formatMoney(amounts.refunded, order.currency)}` : formatMoney(0, order.currency)} />
          <Row label="Net volume" value={formatMoney(amounts.netGross, order.currency)} />
          <Row label="Platform commission (net, 10%)" value={formatMoney(amounts.platformFee, order.currency)} />
          <Row label="Seller earning (net, 90%)" value={formatMoney(amounts.sellerEarning, order.currency)} />
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Stripe references &amp; timeline</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row label="Checkout Session" value={order.stripeCheckoutSessionId ?? "—"} mono />
          <Row label="Payment Intent" value={order.stripePaymentIntentId ?? "—"} mono />
          <Row label="Charge (last refund)" value={order.stripeChargeId ?? "—"} mono />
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
