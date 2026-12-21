"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { getMyOrders, type OrderDetail } from "@/lib/orders";

const PAGE_SIZE = 20;

export default function BuyerOrdersPage() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isSessionPending) return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }

    let active = true;
    setIsLoading(true);
    setError("");
    void getMyOrders(page, PAGE_SIZE)
      .then((result) => {
        if (!active) return;
        setOrders(result.items);
        setTotalPages(result.meta.totalPages);
        setTotal(result.meta.total);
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
  }, [isSessionPending, session?.user, page, router]);

  if (isSessionPending) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-6">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">My orders</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {total} {total === 1 ? "order" : "orders"}
        </p>
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" />
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <Card className="mt-8">
          <CardContent className="py-12 text-center">
            <p className="font-medium">No orders yet</p>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Orders created through checkout will appear here.
            </p>
            <Button asChild className="mt-5">
              <Link href="/explore">Browse products</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const item = order.items[0];
            return (
              <Card key={order._id}>
                <CardHeader>
                  <CardTitle className="text-base">{order.orderNumber}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <dl className="grid gap-2 text-sm">
                    <div>
                      <dt className="text-zinc-500">Product</dt>
                      <dd className="font-medium">{item?.productName ?? "Product"}</dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Payment</dt>
                      <dd className="font-medium capitalize">
                        {order.paymentStatus.replaceAll("_", " ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Date</dt>
                      <dd>{new Date(order.createdAt).toLocaleDateString()}</dd>
                    </div>
                  </dl>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">
                      {(order.totalAmount / 100).toLocaleString("en-US", {
                        style: "currency",
                        currency: order.currency.toUpperCase(),
                      })}
                    </span>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/account/orders/${order._id}`}>Details</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Order history pagination"
          className="mt-8 flex items-center justify-between"
        >
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            <ChevronLeft className="size-4" /> Previous
          </Button>
          <span className="text-sm text-zinc-500">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next <ChevronRight className="size-4" />
          </Button>
        </nav>
      ) : null}
    </main>
  );
}
