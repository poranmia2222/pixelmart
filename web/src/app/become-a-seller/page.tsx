"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Circle, Clock, Sparkles } from "lucide-react";
import { toast } from "react-toastify";

import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SiteFooter } from "@/components/home/site-footer";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const SPECIALTIES = [
  "UI Kits & Design Systems",
  "Website Templates",
  "Source Code",
  "3D & Illustrations",
  "E-books & Decks",
];

interface SellerApplication {
  _id: string;
  storeName: string;
  storeDescription: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt?: string;
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session, isPending, error: sessionError } = useSession();

  const [studio, setStudio] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [portfolio, setPortfolio] = useState("");
  const [sample, setSample] = useState("");
  const [plans, setPlans] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loadingApplication, setLoadingApplication] = useState(true);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/login?redirect=/become-a-seller");
    }
  }, [isPending, session, router]);

  const loadApplication = useCallback(async () => {
    setLoadingApplication(true);
    try {
      const response = await fetch(`${apiUrl}/api/v1/seller-applications/me`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      if (response.status === 404) {
        setApplication(null);
        return;
      }
      const payload = (await response.json()) as {
        success?: boolean;
        data?: SellerApplication;
        message?: string;
      };
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Could not load your application status");
      }
      setApplication(payload.data ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your application status");
    } finally {
      setLoadingApplication(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    void Promise.resolve().then(loadApplication);
  }, [session, loadApplication]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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

    const storeDescription = [
      `Specialty: ${specialty}`,
      `Portfolio: ${portfolio.trim()}`,
      `Sample: ${sample.trim()}`,
      `Publishing plans: ${plans.trim()}`,
    ].join("\n").slice(0, 1000);

    setSubmitting(true);
    try {
      const response = await fetch(`${apiUrl}/api/v1/seller-applications`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: studio.trim(),
          storeDescription,
        }),
      });
      const payload = (await response.json()) as {
        success?: boolean;
        data?: SellerApplication;
        message?: string;
      };
      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.message || "Could not submit seller application");
      }
      setApplication(payload.data);
      toast.success("Seller application submitted.");
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : "Could not submit seller application";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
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

  const status = application?.status ?? "none";
  const userRole = (session.user as { role?: string | null }).role;
  const alreadySeller = userRole === "seller" || userRole === "admin";

  return (
    <>
      <main className="mx-auto w-full max-w-6xl px-6 py-12">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
          <Sparkles className="size-3.5" />
          90% Creator Revenue Share
        </p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Apply to become a PixelMart creator
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-500 dark:text-zinc-400">
          Submit your store details for admin review. Approved sellers can publish
          digital products and keep 90% of every sale.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.35fr_0.85fr]">
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Studio &amp; portfolio details
            </h2>

            {alreadySeller ? (
              <Alert className="mt-6">
                <AlertDescription>
                  Your account already has seller access.{" "}
                  <Link href="/seller" className="font-semibold underline">Open Seller Studio</Link>.
                </AlertDescription>
              </Alert>
            ) : status === "pending" ? (
              <Alert className="mt-6">
                <AlertDescription>
                  Your application is pending admin review. You can only have one
                  pending application at a time.
                </AlertDescription>
              </Alert>
            ) : (
              <form className="mt-6 space-y-5" onSubmit={(event) => void handleSubmit(event)}>
                {error ? (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                ) : null}
                {status === "rejected" && application?.rejectionReason ? (
                  <Alert variant="destructive">
                    <AlertDescription>
                      Previous application rejected: {application.rejectionReason}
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
                      maxLength={100}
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
                  <Label htmlFor="sample">Sample Product Link (Figma, Demo, or Repo)</Label>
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

                <Button type="submit" disabled={submitting} className="h-12 w-full sm:w-auto">
                  {submitting ? "Submitting..." : "Submit Seller Application"}
                  <ArrowRight className="size-4" />
                </Button>
              </form>
            )}
          </section>

          <aside className="h-fit rounded-2xl border border-zinc-200 bg-zinc-50 p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/50">
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Application status
            </h2>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-950">
              {(["pending", "approved", "rejected"] as const).map((option) => (
                <span
                  key={option}
                  className={`rounded-lg py-2 text-center text-xs font-semibold capitalize ${
                    status === option
                      ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-400"
                  }`}
                >
                  {option}
                </span>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              {loadingApplication ? (
                <p className="text-sm text-zinc-500">Loading application status...</p>
              ) : !application ? (
                <>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    No application submitted yet
                  </p>
                  <p className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                    Complete the form to submit your store for admin review.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      #{application._id.slice(-6).toUpperCase()}
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold capitalize text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      <Clock className="size-3" />
                      {application.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {application.storeName}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                    Submitted {formatDate(application.createdAt)}.
                  </p>
                  {application.rejectionReason ? (
                    <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
                      Reason: {application.rejectionReason}
                    </p>
                  ) : null}
                </>
              )}

              <ol className="mt-6 space-y-5 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                {[
                  { label: "Submit store & portfolio details", state: application ? "complete" : "active" },
                  { label: "Admin review of application", state: application?.status === "pending" ? "active" : application ? "complete" : "upcoming" },
                  { label: "Seller access & product publishing", state: alreadySeller ? "complete" : "upcoming" },
                ].map((step, index) => (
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
                    <p
                      className={`text-xs font-medium ${
                        step.state === "upcoming"
                          ? "text-zinc-400"
                          : "text-zinc-800 dark:text-zinc-100"
                      }`}
                    >
                      {step.label}
                      {index === 1 && step.state === "active" ? (
                        <span className="mt-1 block text-[11px] text-indigo-600 dark:text-indigo-400">
                          In progress
                        </span>
                      ) : null}
                    </p>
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
