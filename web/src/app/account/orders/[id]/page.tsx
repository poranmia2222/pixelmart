import { Suspense } from "react";

import { CustomerOrderDetail } from "@/components/orders/customer-order-detail";

export default function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <CustomerOrderDetail params={params} />
    </Suspense>
  );
}
