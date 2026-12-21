import { Suspense } from "react";

import { SellerOrderDetail } from "@/components/orders/seller-order-detail";

export default function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <SellerOrderDetail params={params} />
    </Suspense>
  );
}
