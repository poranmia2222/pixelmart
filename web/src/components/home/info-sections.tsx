"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Download,
  FileCheck2,
  Quote,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

const WHY_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Human-reviewed quality",
    body: "Every file is inspected before listing so teams never waste hours cleaning up broken layers or outdated dependencies.",
  },
  {
    icon: RefreshCw,
    title: "Instant lifetime updates",
    body: "Download clean ZIP archives anytime from your Buyer Dashboard whenever creators ship new releases.",
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: "Discover & inspect",
    body: "Filter by format, license, and rating. Preview live demos, file trees, and verified buyer reviews.",
  },
  {
    icon: CreditCard,
    title: "Purchase with clarity",
    body: "Transparent USD pricing with Personal or Commercial licensing and instant PDF invoice receipts.",
  },
  {
    icon: Download,
    title: "Download & ship",
    body: "Access your organized source files immediately and receive email alerts for version updates.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Linearity saved our three-person team at least four weeks of component setup. Every Tailwind token mapped cleanly.",
    name: "Hannah Lindqvist",
    role: "Product Lead at Northstar",
  },
  {
    quote:
      "The source code starters on PixelMart are actually readable. No bloated dependencies, just clean TypeScript and tests.",
    name: "Devon Brooks",
    role: "Staff Engineer at Relay",
  },
  {
    quote:
      "As a creator, keeping 90% of every sale with instant payouts and zero marketplace clutter made PixelMart our main storefront.",
    name: "Sofia Alvarez",
    role: "Founder, Studio Kanso",
  },
];

export function InfoSections() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <motion.section
        id="why"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mx-auto max-w-6xl px-6 py-20"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
          Why PixelMart
        </p>
        <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
              Built for teams that care about the details.
            </h2>
            <p className="mt-5 text-base leading-7 text-zinc-600 dark:text-zinc-400">
              Every file is inspected before listing so teams never waste hours
              cleaning up broken layers, stale tokens, or outdated dependencies.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {WHY_ITEMS.map(({ icon: Icon, title, body }) => (
              <motion.article
                key={title}
                whileHover={reduceMotion ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                  {body}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </motion.section>

      <motion.section
        id="how"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="border-y border-zinc-200 bg-zinc-50/70 py-20 dark:border-zinc-800 dark:bg-zinc-950/50"
      >
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
            How it works
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
            From discovery to ship day.
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map(({ icon: Icon, title, body }, index) => (
              <motion.article
                key={title}
                whileHover={reduceMotion ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="relative rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <span className="absolute right-6 top-5 text-4xl font-semibold text-zinc-100 dark:text-zinc-900">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="flex size-10 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                  {body}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mx-auto max-w-6xl px-6 py-20"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
          Trusted by product teams
        </p>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Loved by designers and engineers.
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <motion.figure
              key={testimonial.name}
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <Quote className="size-6 text-indigo-500" />
              <blockquote className="mt-5 flex-1 text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                “{testimonial.quote}”
              </blockquote>
              <figcaption className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {testimonial.name}
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {testimonial.role}
                </p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </motion.section>

      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mx-auto max-w-6xl px-6 pb-20"
      >
        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-8 py-12 text-white dark:bg-zinc-900 sm:px-12">
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-fuchsia-500/20 blur-3xl" />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
                <FileCheck2 className="size-4" />
                Creator Program
              </p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Turn your design systems and code kits into recurring revenue.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-300">
                Keep 90% of every sale, track real-time analytics, and reach
                120,000+ monthly designers and developers.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Link
                href="/become-a-seller"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                Apply to Sell <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-white transition hover:border-zinc-400"
              >
                Creator Dashboard
              </Link>
            </div>
          </div>
        </div>
      </motion.section>
    </>
  );
}
