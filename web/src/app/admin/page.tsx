"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminOrders } from "@/lib/orders";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function getCount(path: string) {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    data?: unknown[];
    meta?: { total?: number };
  };
  if (!response.ok || !payload.success) return 0;
  return payload.meta?.total ?? (Array.isArray(payload.data) ? payload.data.length : 0);
}

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState({ orders: 0, pendingProducts: 0, applications: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([
      getAdminOrders(1, 1).then((result) => result.meta.total),
      getCount("/api/v1/admin/products/pending?limit=1"),
      getCount("/api/v1/seller-applications?status=pending&limit=1"),
    ])
      .then(([orders, pendingProducts, applications]) => {
        if (active) setCounts({ orders, pendingProducts, applications });
      })
      .catch(() => {
        if (active) setCounts({ orders: 0, pendingProducts: 0, applications: 0 });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-5 animate-spin text-indigo-500" />
      </div>
    );
  }

  const cards = [
    { label: "Orders", value: counts.orders, href: "/admin/orders" },
    { label: "Pending products", value: counts.pendingProducts, href: "/admin/products" },
    { label: "Pending seller applications", value: counts.applications, href: "/admin/seller-applications" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Admin overview</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.label} href={card.href}>
            <Card className="transition hover:border-indigo-300">
              <CardHeader><CardTitle className="text-sm text-zinc-500">{card.label}</CardTitle></CardHeader>
              <CardContent className="text-3xl font-semibold">{card.value}</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
