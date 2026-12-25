"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Boxes,
  ClipboardCheck,
  House,
  LayoutDashboard,
  PackageCheck,
  ReceiptText,
  Star,
  Users,
  WalletCards,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/seller-applications", label: "Seller Applications", icon: ClipboardCheck },
  { href: "/admin/products", label: "Product Moderation", icon: PackageCheck },
  { href: "/admin/orders", label: "Orders Management", icon: Boxes },
  { href: "/admin/payments", label: "Payments", icon: WalletCards },
  { href: "/admin/reviews", label: "Reviews Management", icon: Star },
  { href: "/account/profile", label: "Profile", icon: ReceiptText },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;
    const user = session?.user as { role?: string } | undefined;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") router.replace("/dashboard");
  }, [isPending, session?.user, router]);

  if (isPending) return <main className="min-h-screen bg-zinc-50" />;

  const user = session?.user as { name?: string; email?: string } | undefined;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-52 border-r border-zinc-200 bg-white md:flex md:flex-col dark:border-zinc-800 dark:bg-zinc-950">
        <Link href="/admin" className="flex h-16 items-center gap-2 px-5">
          <span className="grid size-8 place-items-center rounded-xl bg-indigo-600 text-xs font-bold text-white">PM</span>
          <span className="font-semibold">PixelMart</span>
          <span className="text-xs text-zinc-400">Admin</span>
        </Link>
        <nav className="space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  active
                    ? "bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                }`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-zinc-100 p-3 text-xs text-zinc-500 dark:border-zinc-800">
          <Link href="/" className="block rounded-lg px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900">Buyer View</Link>
          <Link href="/seller/orders" className="block rounded-lg px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900">Seller View</Link>
        </div>
      </aside>

      <div className="md:pl-52">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/90 px-5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
          <span className="text-sm font-medium">
            {NAV_ITEMS.find((item) => item.href !== "/admin" && pathname.startsWith(item.href))?.label ?? "Overview"}
          </span>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <House className="size-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </Link>
            <div className="text-right text-xs">
              <p className="font-medium">{user?.name ?? "Admin"}</p>
              <p className="text-zinc-500">{user?.email}</p>
            </div>
          </div>
        </header>
        <nav className="flex overflow-x-auto border-b border-zinc-200 bg-white px-3 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap px-3 py-3 text-xs ${
                pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
                  ? "border-b-2 border-indigo-600 font-medium text-indigo-700"
                  : "text-zinc-500"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
