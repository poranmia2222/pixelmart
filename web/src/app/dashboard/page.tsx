"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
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
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Manage your PixelMart account and Phase 6 order activity.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {user.role !== "admin" && user.role !== "seller" ? (
          <Card>
            <CardHeader>
              <CardTitle>Buyer orders</CardTitle>
              <CardDescription>View purchases and download eligible products.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/account/orders">View orders</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
        {user.role === "seller" ? (
          <Card>
            <CardHeader>
              <CardTitle>Seller orders</CardTitle>
              <CardDescription>Review sales and earnings.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/seller/orders">Open seller dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
        {user.role === "admin" ? (
          <Card>
            <CardHeader>
              <CardTitle>Admin orders</CardTitle>
              <CardDescription>Review and filter marketplace orders.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/admin/orders">Open admin dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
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
