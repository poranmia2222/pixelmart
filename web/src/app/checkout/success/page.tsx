import { Suspense } from "react";

import { CheckoutSuccess } from "@/components/orders/checkout-success";

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; sessionId?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <CheckoutSuccess searchParams={searchParams} />
    </Suspense>
  );
}
