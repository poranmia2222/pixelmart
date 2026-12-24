"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Application = {
  _id: string;
  storeName: string;
  storeDescription: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
  userId: string;
};

export default function AdminSellerApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiUrl}/api/v1/seller-applications?limit=50`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json()) as { success?: boolean; data?: Application[]; message?: string };
      if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
        throw new Error(payload.message || "Could not load seller applications");
      }
      setApplications(payload.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load seller applications");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const review = async (id: string, action: "approve" | "reject") => {
    const body =
      action === "reject"
        ? JSON.stringify({ rejectionReason: "Application rejected by admin" })
        : undefined;
    const response = await fetch(`${apiUrl}/api/v1/seller-applications/${id}/${action}`, {
      method: "PATCH",
      credentials: "include",
      headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body,
    });
    if (response.ok) await load();
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Seller Applications</h1>
      {error ? <Alert variant="destructive" className="mt-6"><AlertDescription>{error}</AlertDescription></Alert> : null}
      {isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="size-4 animate-spin" /> Loading applications...</div>
      ) : applications.length === 0 ? (
        <Card className="mt-8"><CardContent className="py-12 text-center text-sm text-zinc-500">No seller applications.</CardContent></Card>
      ) : (
        <Card className="mt-6">
          <CardContent className="divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
            {applications.map((application) => (
              <div key={application._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{application.storeName}</p>
                    <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{application.status}</span>
                  </div>
                  <p className="mt-1 max-w-2xl text-sm text-zinc-500">{application.storeDescription}</p>
                  <p className="mt-1 text-xs text-zinc-400">Applicant ID: {application.userId}</p>
                </div>
                {application.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void review(application._id, "approve")}>Approve</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => void review(application._id, "reject")}>Reject</Button>
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
