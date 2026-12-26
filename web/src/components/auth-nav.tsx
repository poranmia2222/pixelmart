"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { signOut, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Explore Products", href: "/explore" },
  { label: "Become a Seller", href: "/become-a-seller" },
];

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/70 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950";

const accountLinkClass = `h-9 rounded-lg px-3 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 ${focusRing}`;
const primaryClass = `h-9 rounded-lg bg-violet-600 px-3.5 text-[13px] font-medium text-white hover:bg-violet-700 dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500 ${focusRing}`;
const mobileActionClass = `h-10 rounded-lg text-sm ${focusRing}`;
const mobilePrimaryClass = `h-10 rounded-lg bg-violet-600 text-sm font-medium text-white hover:bg-violet-700 dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500 ${focusRing}`;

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

  const isNavLinkActive = (href: string) => pathname === href;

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

  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const roleAction =
    userRole === "admin"
      ? { label: "Admin", href: "/admin/orders" }
      : userRole === "seller"
        ? { label: "Seller", href: "/seller/orders" }
        : { label: "Orders", href: "/account/orders" };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white/95 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/95">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-6">
        {/* Left — Brand */}
        <Link
          href="/"
          className={`group inline-flex shrink-0 items-center gap-2.5 rounded-lg ${focusRing}`}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-violet-600 text-xs font-bold tracking-tight text-white shadow-sm transition-colors group-hover:bg-violet-700 dark:bg-violet-500 dark:group-hover:bg-violet-400">
            PM
          </span>
          <span className="text-[17px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            PixelMart
          </span>
        </Link>

        {/* Center — Main navigation */}
        <nav
          aria-label="Marketplace navigation"
          className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isNavLinkActive(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9 shrink-0 items-center rounded-lg px-3 text-[13px] font-medium transition-colors ${focusRing} ${
                  active
                    ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right — User actions */}
        <div className="ml-auto hidden shrink-0 items-center gap-1.5 xl:flex">
          {isPending ? (
            <span className="px-2 text-[13px] text-zinc-400" aria-live="polite">
              Loading
            </span>
          ) : session?.user ? (
            <>
              <nav aria-label="Account navigation" className="flex items-center gap-1">
                <Button variant="ghost" size="sm" className={accountLinkClass} asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
                <Button variant="ghost" size="sm" className={accountLinkClass} asChild>
                  <Link href={roleAction.href}>{roleAction.label}</Link>
                </Button>
              </nav>

              <span
                aria-hidden="true"
                className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800"
              />

              <Button
                variant="ghost"
                size="sm"
                className={`h-9 rounded-lg px-2.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 ${focusRing}`}
                onClick={handleSignOut}
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className={accountLinkClass} asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button size="sm" className={primaryClass} asChild>
                <Link href="/register">Register</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className={`ml-auto grid size-10 shrink-0 place-items-center rounded-lg border border-zinc-200 text-zinc-700 transition-colors hover:bg-zinc-100 xl:hidden dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900 ${focusRing}`}
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-zinc-200/80 bg-white px-4 py-3 shadow-sm xl:hidden dark:border-zinc-800 dark:bg-zinc-950"
        >
          <nav
            aria-label="Mobile marketplace navigation"
            className="mx-auto flex max-w-7xl flex-col"
          >
            {NAV_LINKS.map((link) => {
              const active = isNavLinkActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${focusRing} ${
                    active
                      ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                      : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              {isPending ? (
                <span
                  className="col-span-2 px-3 py-2 text-sm text-zinc-400"
                  aria-live="polite"
                >
                  Loading
                </span>
              ) : session?.user ? (
                <>
                  <Button variant="outline" className={mobileActionClass} asChild>
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                      Dashboard
                    </Link>
                  </Button>
                  <Button variant="outline" className={mobileActionClass} asChild>
                    <Link href={roleAction.href} onClick={() => setMobileOpen(false)}>
                      {roleAction.label}
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className={`col-span-2 h-10 rounded-lg text-sm text-zinc-600 dark:text-zinc-300 ${focusRing}`}
                    onClick={() => void handleSignOut()}
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" className={mobileActionClass} asChild>
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Login
                    </Link>
                  </Button>
                  <Button className={mobilePrimaryClass} asChild>
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      Register
                    </Link>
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
