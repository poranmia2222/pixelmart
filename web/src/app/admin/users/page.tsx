"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminUsersPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">User Management</h1>
      <Alert className="mt-6">
        <AlertDescription>
          The repository does not currently expose admin user-list/block/unblock
          API routes. This page is intentionally not displaying fabricated users.
        </AlertDescription>
      </Alert>
    </div>
  );
}
