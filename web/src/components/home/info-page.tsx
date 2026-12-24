import Link from "next/link";

import { SiteFooter } from "@/components/home/site-footer";

export type InfoPageSection = {
  heading: string;
  paragraphs: string[];
};

export function InfoPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoPageSection[];
}) {
  return (
    <main className="flex flex-col">
      <section className="border-b border-zinc-200 bg-zinc-50/70 py-16 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="mx-auto max-w-4xl px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
            {intro}
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl flex-1 px-6 py-14">
        <div className="space-y-10">
          {sections.map((section) => (
            <article key={section.heading}>
              <h2 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-7 text-zinc-600 dark:text-zinc-400"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="mt-14 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          Questions about an order, payout, or listing? Start from your{" "}
          <Link href="/dashboard" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            account dashboard
          </Link>{" "}
          or browse the{" "}
          <Link href="/explore" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            marketplace
          </Link>
          .
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
