"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Bell, CircleDollarSign, House, LayoutDashboard, Package, PlusCircle, ReceiptText, Star, UserRound } from "lucide-react";

import { authClient, useSession } from "@/lib/auth-client";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/seller", label: "Overview", icon: LayoutDashboard },
  { href: "/seller/products", label: "My Products", icon: Package },
  { href: "/seller/products/add", label: "Add Product", icon: PlusCircle },
  { href: "/seller/orders", label: "Sales & Orders", icon: ReceiptText },
  { href: "/seller/earnings", label: "Earnings", icon: CircleDollarSign },
  { href: "/seller/reviews", label: "Reviews", icon: Star },
  { href: "/account/profile", label: "Profile", icon: UserRound },
];

export function SellerShell({ children, title }: { children: React.ReactNode; title: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [canonicalUser, setCanonicalUser] = useState<{
    name?: string;
    email?: string;
    image?: string;
    role?: string;
  } | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);

  useEffect(() => {
    if (isPending) return;
    let active = true;
    if (!session?.user) {
      router.replace("/login");
      return;
    }

    void authClient
      .getSession({ query: { disableCookieCache: true } })
      .then((result) => {
        if (!active) return;
        const user = result.data?.user as
          | { name?: string; email?: string; image?: string; role?: string }
          | undefined;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (user.role !== "seller") {
          router.replace("/dashboard");
          return;
        }
        setCanonicalUser(user);
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setCheckingRole(false);
      });

    return () => {
      active = false;
    };
  }, [isPending, session?.user, router]);

  if (isPending || checkingRole) return <main className="min-h-screen bg-[#f7f8fa]" />;
  if (!canonicalUser) return null;
  const user = canonicalUser;

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-zinc-950">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-zinc-200 bg-white md:flex">
        <Link href="/" className="flex h-[72px] items-center gap-2 px-6">
          <span className="grid size-8 place-items-center rounded-xl bg-indigo-600 text-xs font-bold text-white">P</span>
          <span className="text-lg font-semibold">PixelMart</span>
          <span className="ml-2 rounded-md bg-zinc-100 px-2 py-1 text-[11px] text-zinc-600">Creator</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/seller/products"
              ? pathname === item.href
              : item.href === "/seller"
                ? pathname === "/seller"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${active ? "bg-indigo-50 font-medium text-indigo-700" : "text-zinc-600 hover:bg-zinc-100"}`}>
                <Icon className="size-[18px]" />{item.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-4 border-t border-zinc-100 pt-4">
          <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-600 hover:bg-zinc-100">
            <Package className="size-[18px]" />
            Browse Marketplace
          </Link>
        </div>
      </aside>
      <div className="md:pl-[250px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-zinc-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <h1 className="text-lg font-semibold">{title}</h1>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <House className="size-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </Link>
            <button className="grid size-9 place-items-center rounded-full border border-zinc-200" aria-label="Notifications"><Bell className="size-4" /></button>
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="size-9 rounded-full object-cover" />
            ) : (
              <span className="grid size-9 place-items-center rounded-full bg-amber-100 text-xs font-semibold text-amber-800">{(user?.name || user?.email || "S").slice(0, 1).toUpperCase()}</span>
            )}
            <span className="hidden text-sm sm:inline">{user?.name || "Seller"}</span>
          </div>
        </header>
        <nav className="flex overflow-x-auto border-b border-zinc-200 bg-white px-3 md:hidden">
          {NAV_ITEMS.map((item) => <Link key={item.href} href={item.href} className={`whitespace-nowrap px-3 py-3 text-xs ${pathname === item.href ? "border-b-2 border-indigo-600 text-indigo-700" : "text-zinc-500"}`}>{item.label}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  );
}
