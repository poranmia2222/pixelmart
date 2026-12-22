"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

  if (
    AUTH_ROUTES.includes(pathname) ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/seller") ||
    pathname.startsWith("/account")
  ) {
    return null;
  }

  const handleSignOut = async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login");
          router.refresh();
        },
      },
    });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-8 px-6">
        <Link
          href="/"
          className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          PixelMart
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isPending ? (
            <span className="text-sm text-zinc-400">Loading...</span>
          ) : session?.user ? (
            <>
              <span className="hidden text-sm text-zinc-500 lg:inline dark:text-zinc-400">
                {session.user.email}
              </span>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/account/profile">Profile</Link>
              </Button>
              {(session.user as { role?: string }).role === "admin" ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin/orders">Admin</Link>
                </Button>
              ) : (session.user as { role?: string }).role === "seller" ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/seller/orders">Seller</Link>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/account/orders">Orders</Link>
                </Button>
              )}
              <Button size="sm" asChild>
                <Link href="/become-a-seller">Start Selling</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/become-a-seller">Start Selling</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
