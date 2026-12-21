import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-zinc-50" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
