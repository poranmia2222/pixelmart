"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type SessionUser = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  isBlocked?: boolean | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending, error } = useSession();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  if (isPending) {
    return (
      <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
        <p className="text-sm text-zinc-500">Loading your session...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>
            Could not load your session. Please try signing in again.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  const user = session?.user as SessionUser | undefined;

  if (!user) {
    return (
      <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
        <p className="text-sm text-zinc-500">Redirecting to sign in...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Protected page example. This area requires an authenticated session.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Your current Better Auth session details.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800">
            <span className="text-zinc-500">Name</span>
            <span className="font-medium">{user.name || "—"}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800">
            <span className="text-zinc-500">Email</span>
            <span className="font-medium">{user.email || "—"}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800">
            <span className="text-zinc-500">Role</span>
            <span className="font-medium capitalize">{user.role || "buyer"}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-500">Status</span>
            <span className="font-medium">{user.isBlocked ? "Blocked" : "Active"}</span>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
