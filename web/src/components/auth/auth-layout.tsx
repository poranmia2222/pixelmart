import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Quote, Star } from "lucide-react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-white dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          PixelMart
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Back to Marketplace
        </Link>
      </div>
      {children}
    </main>
  );
}

export function AuthFormPanel({ children }: { children: ReactNode }) {
  return (
    <section className="flex px-6 pb-16 pt-4 sm:px-10 lg:px-14">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-8">
        {children}
      </div>
    </section>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 py-1">
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      <span className="text-xs text-zinc-400">{label}</span>
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-white text-base font-bold text-[#4285F4] shadow-sm">
        G
      </span>
      Continue with Google
    </button>
  );
}

const MARKETING_CARDS = {
  signin: [
    { rating: "4.9 (142)", name: "Linearity UI Kit", meta: "Figma + React", price: "$68" },
    { rating: "5.0 (218)", name: "SaaSFoundry Kit", meta: "Next.js 15", price: "$129" },
  ],
  signup: [
    { rating: "4.9 (67)", name: "Forma 3D Icons", meta: "180 PNG & Blend", price: "$38" },
    { rating: "4.8 (96)", name: "Monolith Folio", meta: "Astro + Tailwind", price: "$49" },
  ],
};

export function MarketingPanel({ variant }: { variant: "signin" | "signup" }) {
  const isSignIn = variant === "signin";

  return (
    <aside className="relative m-0 overflow-hidden rounded-none bg-zinc-950 px-8 py-12 text-white lg:m-4 lg:rounded-3xl lg:px-12 lg:py-14 dark:bg-zinc-900">
      <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-fuchsia-500/10 blur-3xl" />

      <div className="relative flex h-full min-h-[520px] flex-col justify-between gap-12">
        <div>
          <p className="inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300">
            {isSignIn
              ? "14,200+ Curated Digital Assets"
              : "For Buyers & Independent Creators"}
          </p>

          <h2 className="mt-8 max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {isSignIn ? (
              <>
                Ship faster with vetted
                <br />
                UI kits &amp; code starters.
              </>
            ) : (
              <>Discover or sell high-craft digital products.</>
            )}
          </h2>

          <p className="mt-5 max-w-md text-sm leading-7 text-zinc-400">
            {isSignIn
              ? "Instant ZIP downloads, lifetime version updates, and commercial licensing in one unified workspace."
              : "One account unlocks instant asset downloads, team licensing, and an 88% creator revenue share."}
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {MARKETING_CARDS[variant].map((card) => (
              <div
                key={card.name}
                className="rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex items-center gap-1 text-xs text-amber-400">
                  <Star className="size-3.5 fill-amber-400" />
                  <span>{card.rating}</span>
                </div>
                <p className="mt-8 text-sm font-semibold">{card.name}</p>
                <p className="mt-1 text-xs text-zinc-500">{card.meta}</p>
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-lg font-semibold">{card.price}</span>
                  <ArrowUpRight className="size-4 text-zinc-500" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <figure className="border-t border-white/10 pt-8">
          <Quote className="size-6 text-indigo-400" />
          <blockquote className="mt-4 max-w-md text-sm leading-7 text-zinc-200">
            {isSignIn
              ? "“Every asset we buy on PixelMart drops cleanly into production without layer cleanup.”"
              : "“PixelMart made it effortless to sell my 3D packs and track every download.”"}
          </blockquote>
          <figcaption className="mt-4 text-xs text-zinc-500">
            {isSignIn
              ? "Elena Rostova · Studio Kanso"
              : "Marcus Chen · Verified Creator"}
          </figcaption>
        </figure>
      </div>
    </aside>
  );
}
