import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/home/site-footer";

export const metadata: Metadata = {
  title: "Page Not Found — PixelMart",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-68px)] flex-col">
      <section className="grid flex-1 place-items-center px-6 py-20">
        <div className="max-w-xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500">
            404
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-6xl dark:text-zinc-50">
            Page not found
          </h1>
          <p className="mt-5 text-base leading-7 text-zinc-600 dark:text-zinc-400">
            The page you’re looking for doesn’t exist or may have been moved.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Go to Home
            </Link>
            <Link
              href="/explore"
              className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              Browse Products
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
