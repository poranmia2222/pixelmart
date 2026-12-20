import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">
        PixelMart
      </p>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Digital marketplace foundation
      </h1>
      <p className="max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
        Authentication is now wired with Better Auth. Marketplace modules will be
        added on top of this foundation.
      </p>
      <div className="flex items-center gap-3">
        <Button asChild>
          <Link href="/register">Get started</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    </main>
  );
}
