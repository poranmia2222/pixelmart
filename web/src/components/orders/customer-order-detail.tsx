"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { formatMoney, netOrderAmounts, paymentStatusHint } from "@/lib/order-money";
import {
  getDownloadFile,
  getDownloadGrant,
  getOrderDetail,
  type DownloadGrant,
  type OrderDetail,
} from "@/lib/orders";

export function CustomerOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: orderId } = use(params);
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [grant, setGrant] = useState<DownloadGrant | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (isSessionPending) return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }

    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const orderDetail = await getOrderDetail(orderId);
        if (!active) return;
        setOrder(orderDetail);

        if (
          orderDetail.paymentStatus === "paid" ||
          orderDetail.paymentStatus === "partially_refunded"
        ) {
          try {
            setGrant(await getDownloadGrant(orderId));
          } catch (grantError) {
            setGrant(null);
            setError(
              grantError instanceof Error
                ? grantError.message
                : "Download authorization is unavailable"
            );
          }
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load order"
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isSessionPending, session?.user, orderId, router]);

  const handleDownload = async () => {
    if (!grant) return;
    setIsDownloading(true);
    setError("");
    try {
      // Grants expire after 5 minutes; request a fresh one at click time.
      const freshGrant = await getDownloadGrant(orderId);
      setGrant(freshGrant);
      const file = await getDownloadFile(freshGrant.downloadUrl);
      window.location.assign(file.url);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Could not prepare download"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  if (isSessionPending || isLoading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }

  if (error && !order) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </main>
    );
  }

  if (!order) return null;

  const item = order.items[0];
  const amounts = netOrderAmounts(order);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
          Order
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {order.orderNumber}
        </h1>
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Order details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {item ? (
            <div>
              <p className="font-medium">{item.productName}</p>
              <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                Quantity {item.quantity}
              </p>
            </div>
          ) : null}
          <dl className="grid gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Payment</dt>
              <dd className="font-medium capitalize">
                {order.paymentStatus.replaceAll("_", " ")}
              </dd>
            </div>
            <p className="-mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {paymentStatusHint(order.paymentStatus)}
            </p>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Status</dt>
              <dd className="font-medium capitalize">{order.orderStatus}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Total</dt>
              <dd className="font-medium">
                {formatMoney(order.totalAmount, order.currency)}
              </dd>
            </div>
            {amounts.refunded > 0 ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-500">Refunded</dt>
                  <dd className="font-medium text-red-600">
                    -{formatMoney(amounts.refunded, order.currency)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-500">Net paid</dt>
                  <dd className="font-medium">
                    {formatMoney(amounts.netGross, order.currency)}
                  </dd>
                </div>
              </>
            ) : null}
            {order.failureReason ? (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Failure reason</dt>
                <dd className="font-medium capitalize">{order.failureReason.replaceAll("_", " ")}</dd>
              </div>
            ) : null}
          </dl>

          {grant ? (
            <Button
              type="button"
              className="mt-2"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
            >
              {isDownloading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Download {grant.fileName}
            </Button>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Download becomes available after payment or may be unavailable if
              private storage is not configured.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
