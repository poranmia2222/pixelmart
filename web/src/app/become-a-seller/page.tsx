"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Circle, Clock, Sparkles } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SiteFooter } from "@/components/home/site-footer";

const SPECIALTIES = [
  "UI Kits & Design Systems",
  "Website Templates",
  "Source Code",
  "3D & Illustrations",
  "E-books & Decks",
];

const TIMELINE = [
  { label: "Application received & verified", state: "complete" },
  { label: "Sample file inspection in progress", state: "active" },
  { label: "Stripe Connect payout onboarding", state: "upcoming" },
] as const;

interface Submission {
  id: string;
  studio: string;
  date: string;
}

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session, isPending, error: sessionError } = useSession();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/login?redirect=/become-a-seller");
    }
  }, [isPending, session, router]);

  const [studio, setStudio] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [portfolio, setPortfolio] = useState("");
  const [sample, setSample] = useState("");
  const [plans, setPlans] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!studio.trim() || !portfolio.trim() || !sample.trim() || !plans.trim()) {
      setError("Please complete every field before submitting.");
      return;
    }

    if (!confirmed) {
      setError("Please confirm that the submitted assets are your original work.");
      return;
    }

    const date = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date());

    setSubmission({
      id: `#APP-${Math.floor(1000 + Math.random() * 9000)}`,
      studio: studio.trim(),
      date,
    });
  };

  if (isPending) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6">
        <p className="text-sm text-zinc-500">Loading your session...</p>
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>
            Could not load your session. Please try signing in again.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  if (!session?.user) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6">
        <p className="text-sm text-zinc-500">Redirecting to sign in...</p>
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto w-full max-w-6xl px-6 py-12">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
          <Sparkles className="size-3.5" />
          88% Creator Revenue Share
        </p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Apply to become a PixelMart creator
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-500 dark:text-zinc-400">
          We review portfolios within 48 hours to keep catalog quality high for
          buyers.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.35fr_0.85fr]">
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Studio &amp; portfolio details
            </h2>

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              {submission ? (
                <Alert>
                  <AlertDescription>
                    Application {submission.id} is queued for review. This demo
                    does not send data to a server yet.
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="studio">Creator or Studio Name</Label>
                  <Input
                    id="studio"
                    value={studio}
                    onChange={(event) => setStudio(event.target.value)}
                    placeholder="Studio Kanso"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialty">Primary Specialty</Label>
                  <select
                    id="specialty"
                    value={specialty}
                    onChange={(event) => setSpecialty(event.target.value)}
                    className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  >
                    {SPECIALTIES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="portfolio">Portfolio or GitHub URL</Label>
                <Input
                  id="portfolio"
                  type="url"
                  value={portfolio}
                  onChange={(event) => setPortfolio(event.target.value)}
                  placeholder="https://studiokanso.design/work"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sample">
                  Sample Product Link (Figma, Demo, or Repo)
                </Label>
                <Input
                  id="sample"
                  type="url"
                  value={sample}
                  onChange={(event) => setSample(event.target.value)}
                  placeholder="https://figma.com/file/..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="plans">What do you plan to publish first?</Label>
                <textarea
                  id="plans"
                  value={plans}
                  onChange={(event) => setPlans(event.target.value)}
                  placeholder="A multi-brand SaaS UI kit with 340+ Figma variables and matching React + Tailwind components."
                  rows={4}
                  required
                  className="flex min-h-28 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm leading-6 text-zinc-900 outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="mt-1.5 size-4 shrink-0 accent-indigo-600"
                />
                <span>
                  I confirm all submitted assets are original work and comply
                  with PixelMart commercial licensing.
                </span>
              </label>

              <Button type="submit" className="h-12 w-full sm:w-auto">
                Submit Seller Application
                <ArrowRight className="size-4" />
              </Button>
            </form>
          </section>

          <aside className="h-fit rounded-2xl border border-zinc-200 bg-zinc-50 p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/50">
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Application status
            </h2>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-950">
              {["Pending", "Approved", "Rejected"].map((status) => (
                <span
                  key={status}
                  className={`rounded-lg py-2 text-center text-xs font-semibold ${
                    status === "Pending"
                      ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-400"
                  }`}
                >
                  {status}
                </span>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {submission?.id ?? "#APP-4821"}
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                  <Clock className="size-3" />
                  Pending
                </span>
              </div>

              <p className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {submission ? `${submission.studio} · Under Curatorial Review` : "Under Curatorial Review"}
              </p>
              <p className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                Submitted {submission?.date ?? "Dec 19, 2026"} · Estimated
                decision within 24 hours.
              </p>

              <ol className="mt-6 space-y-5 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                {TIMELINE.map((step, index) => (
                  <li key={step.label} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                        step.state === "complete"
                          ? "bg-emerald-500 text-white"
                          : step.state === "active"
                            ? "bg-indigo-500 text-white"
                            : "border border-zinc-300 text-zinc-300 dark:border-zinc-700"
                      }`}
                    >
                      {step.state === "complete" ? (
                        <Check className="size-3" />
                      ) : step.state === "active" ? (
                        <span className="size-1.5 rounded-full bg-white" />
                      ) : (
                        <Circle className="size-2.5" />
                      )}
                    </span>
                    <div>
                      <p
                        className={`text-xs font-medium ${
                          index === 2
                            ? "text-zinc-400"
                            : "text-zinc-800 dark:text-zinc-100"
                        }`}
                      >
                        {step.label}
                      </p>
                      {index === 1 ? (
                        <p className="mt-1 text-[11px] text-indigo-600 dark:text-indigo-400">
                          In progress
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
