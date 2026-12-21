"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminReviewsPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Reviews Management</h1>
      <Alert className="mt-6">
        <AlertDescription>
          The Reviews/Phase 7 backend module is not present in this repository.
          This page is intentionally not using mock review records.
        </AlertDescription>
      </Alert>
    </div>
  );
}
