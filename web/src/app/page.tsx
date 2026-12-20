export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">
        PixelMart
      </p>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Digital marketplace foundation is ready.
      </h1>
      <p className="max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
        Authentication and marketplace modules will be added on top of this
        Next.js + Express + MongoDB foundation.
      </p>
    </main>
  );
}
