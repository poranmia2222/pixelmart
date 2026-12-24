"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Product = {
  _id: string;
  name: string;
  thumbnail?: string;
  status: string;
  price: number;
  rejectionReason?: string;
};

export default function AdminProductModerationPage() {
  const [status, setStatus] = useState("pending");
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (nextStatus: string) => {
    setIsLoading(true);
    setError("");
    try {
      const path =
        nextStatus === "pending"
          ? "/api/v1/admin/products/pending?limit=50"
          : `/api/v1/admin/products?status=${nextStatus}&limit=50`;
      const response = await fetch(`${apiUrl}${path}`, { credentials: "include", headers: { Accept: "application/json" } });
      const payload = (await response.json()) as { success?: boolean; data?: Product[]; message?: string };
      if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
        throw new Error(payload.message || "Could not load products");
      }
      setProducts(payload.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load products");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load(status));
  }, [status, load]);

  const review = async (id: string, action: "approve" | "reject") => {
    const body = action === "reject" ? JSON.stringify({ rejectionReason: "Rejected by admin" }) : undefined;
    const response = await fetch(`${apiUrl}/api/v1/admin/products/${id}/${action}`, {
      method: "PATCH",
      credentials: "include",
      headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body,
    });
    if (response.ok) await load(status);
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Product Moderation</h1>
      <div className="mt-5 flex gap-2">
        {[
          ["pending", "Pending"],
          ["approved", "Approved"],
          ["rejected", "Rejected"],
        ].map(([value, label]) => (
          <Button key={value} size="sm" variant={status === value ? "default" : "outline"} onClick={() => setStatus(value)}>
            {label}
          </Button>
        ))}
      </div>
      {error ? <Alert variant="destructive" className="mt-6"><AlertDescription>{error}</AlertDescription></Alert> : null}
      {isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="size-4 animate-spin" /> Loading products...</div>
      ) : products.length === 0 ? (
        <Card className="mt-6"><CardContent className="py-12 text-center text-sm text-zinc-500">No products in this status.</CardContent></Card>
      ) : (
        <div className="mt-6 space-y-3">
          {products.map((product) => (
            <Card key={product._id}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                  {product.thumbnail ? <Image src={product.thumbnail} alt="" width={64} height={64} unoptimized className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-zinc-500">${(product.price / 100).toFixed(2)}</p>
                  {product.rejectionReason ? <p className="mt-1 text-xs text-red-600">{product.rejectionReason}</p> : null}
                </div>
                {status === "pending" ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void review(product._id, "approve")}>Approve</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => void review(product._id, "reject")}>Reject</Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
