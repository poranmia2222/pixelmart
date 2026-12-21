import { Suspense } from "react";

import { AdminOrderDetail } from "@/components/orders/admin-order-detail";

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <AdminOrderDetail params={params} />
    </Suspense>
  );
}
