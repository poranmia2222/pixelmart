"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { signOut, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "UI Kits", href: "/explore?category=UI%20Kit" },
  { label: "Explore", href: "/explore" },
  { label: "Templates", href: "/explore?category=Website%20Template" },
  { label: "Source Code", href: "/explore?category=Source%20Code" },
  { label: "Become a Seller", href: "/become-a-seller" },
];

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export function AuthNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (
    AUTH_ROUTES.includes(pathname) ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/seller") ||
    pathname.startsWith("/account")
  ) {
    return null;
  }

  const handleSignOut = async () => {
    try {
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success("Signed out successfully.");
            router.push("/login");
            router.refresh();
          },
        },
      });
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/90 bg-white/95 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex h-[68px] w-full max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          PixelMart
        </Link>

        <nav className="hidden items-center gap-1 xl:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 xl:flex">
          {isPending ? (
            <span className="text-sm text-zinc-400">Loading</span>
          ) : session?.user ? (
            <>
              <Button variant="ghost" size="sm" className="text-zinc-600 dark:text-zinc-300" asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              {(session.user as { role?: string }).role === "admin" ? (
                <Button variant="ghost" size="sm" className="text-zinc-600 dark:text-zinc-300" asChild>
                  <Link href="/admin/orders">Admin</Link>
                </Button>
              ) : (session.user as { role?: string }).role === "seller" ? (
                <Button variant="ghost" size="sm" className="text-zinc-600 dark:text-zinc-300" asChild>
                  <Link href="/seller/orders">Seller</Link>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" className="text-zinc-600 dark:text-zinc-300" asChild>
                  <Link href="/account/orders">Orders</Link>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/account/profile">Profile</Link>
              </Button>
              <Button size="sm" className="bg-violet-600 hover:bg-violet-700" asChild>
                <Link href="/become-a-seller">Start Selling</Link>
              </Button>
              <Button variant="ghost" size="sm" className="text-zinc-500" onClick={handleSignOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="text-zinc-600 dark:text-zinc-300" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button size="sm" className="bg-violet-600 hover:bg-violet-700" asChild>
                <Link href="/become-a-seller">Start Selling</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="ml-auto grid size-10 place-items-center rounded-lg border border-zinc-200 text-zinc-700 xl:hidden dark:border-zinc-800 dark:text-zinc-200"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 xl:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <nav className="mx-auto flex max-w-7xl flex-col">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              {session?.user ? (
                <>
                  <Button variant="outline" asChild>
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/account/profile" onClick={() => setMobileOpen(false)}>Profile</Link>
                  </Button>
                  <Button className="col-span-2 bg-violet-600 hover:bg-violet-700" asChild>
                    <Link href="/become-a-seller" onClick={() => setMobileOpen(false)}>Start Selling</Link>
                  </Button>
                  <Button variant="ghost" className="col-span-2" onClick={() => void handleSignOut()}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" asChild>
                    <Link href="/login" onClick={() => setMobileOpen(false)}>Sign In</Link>
                  </Button>
                  <Button className="bg-violet-600 hover:bg-violet-700" asChild>
                    <Link href="/become-a-seller" onClick={() => setMobileOpen(false)}>Start Selling</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
