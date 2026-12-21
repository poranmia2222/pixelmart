import Link from "next/link";
import { XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutCancelPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center px-6 py-12">
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 size-6 text-amber-600" />
            <div>
              <CardTitle>Checkout canceled</CardTitle>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                No payment result was assumed. Your order has not been marked paid
                or failed by this page.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/explore">Browse products</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/account/orders">View my orders</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
