"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { getOrderBySession, type OrderDetail } from "@/lib/orders";

export function CheckoutSuccess({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; sessionId?: string }>;
}) {
  const params = use(searchParams);
  const sessionId = params.session_id ?? params.sessionId;
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState(() =>
    sessionId ? "" : "No Stripe Checkout session ID was provided."
  );
  const [isLoading, setIsLoading] = useState(Boolean(sessionId));

  useEffect(() => {
    if (isSessionPending) return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }
    if (!sessionId) return;

    let active = true;

    void (async () => {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        try {
          const orderDetail = await getOrderBySession(sessionId);
          if (!active) return;
          setOrder(orderDetail);

          if (
            orderDetail.paymentStatus === "paid" ||
            orderDetail.paymentStatus === "partially_refunded" ||
            orderDetail.paymentStatus !== "pending" ||
            attempt === 9
          ) {
            setIsLoading(false);
            return;
          }
        } catch (lookupError) {
          if (!active) return;
          setError(
            lookupError instanceof Error
              ? lookupError.message
              : "Could not verify the checkout session"
          );
          setIsLoading(false);
          return;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 2000));
      }
    })();

    return () => {
      active = false;
    };
  }, [isSessionPending, session?.user, sessionId, router]);

  if (isSessionPending || isLoading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-6">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-5 animate-spin text-indigo-500" />
          Verifying payment status...
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/explore">Return to Explore</Link>
        </Button>
      </main>
    );
  }

  if (!order) return null;

  const isPaid =
    order.paymentStatus === "paid" ||
    order.paymentStatus === "partially_refunded";
  const isPending = order.paymentStatus === "pending";

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            {isPaid ? (
              <CheckCircle2 className="mt-0.5 size-6 text-emerald-600" />
            ) : (
              <Loader2 className="mt-0.5 size-6 animate-spin text-indigo-500" />
            )}
            <div>
              <CardTitle>
                {isPaid
                  ? "Payment confirmed"
                  : isPending
                    ? "Payment verification pending"
                    : "Payment status updated"}
              </CardTitle>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                {isPaid
                  ? "The backend has verified this order as paid."
                  : isPending
                    ? "Checkout completed, but payment verification is still pending. Refresh later for the latest status."
                    : "The backend returned a payment status that is not confirmed as paid."}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Order</dt>
              <dd className="font-medium">{order.orderNumber}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Payment status</dt>
              <dd className="font-medium capitalize">
                {order.paymentStatus.replaceAll("_", " ")}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Order status</dt>
              <dd className="font-medium capitalize">{order.orderStatus}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href={`/account/orders/${order._id}`}>View order details</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/explore">Continue browsing</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
