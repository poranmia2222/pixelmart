"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";

import { authClient, signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AuthDivider,
  AuthFormPanel,
  AuthShell,
  GoogleButton,
  MarketingPanel,
} from "@/components/auth/auth-layout";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      const message = "Email and password are required.";
      setError(message);
      toast.error(message);
      return;
    }

    const requested = new URLSearchParams(window.location.search).get("redirect");
    const redirectTo =
      requested && requested.startsWith("/") && !requested.startsWith("//")
        ? requested
        : "/dashboard";

    setIsLoading(true);
    try {
      const result = await signIn.email({
        email: email.trim(),
        password,
        rememberMe: remember,
      });

      if (result.error) {
        const message = result.error.message || "Invalid email or password.";
        setError(message);
        toast.error(message);
        return;
      }

      const sessionResult = await authClient.getSession({
        query: { disableCookieCache: true },
        fetchOptions: { credentials: "include" },
      });
      if (!sessionResult.data?.user) {
        const message =
          "Sign-in succeeded, but the browser did not establish a usable session. Check the API cookie and cross-origin configuration.";
        setError(message);
        toast.error(message);
        return;
      }

      toast.success("Signed in successfully.");
      window.location.assign(redirectTo);
    } catch {
      const message = "Sign in failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-2">
        <AuthFormPanel>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
            Welcome back
          </h1>
          <p className="mt-3 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
            Sign in to access your downloads, licenses, and studio.
          </p>

          <div className="mt-8 space-y-6">
            <GoogleButton
              onClick={() =>
                {
                  const message =
                    "Google sign-in is not configured for this deployment yet. Use email instead.";
                  setNotice(message);
                  toast.info(message);
                }
              }
            />

            <AuthDivider label="or sign in with email" />

            <form className="space-y-5" onSubmit={handleSubmit}>
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              {notice ? (
                <Alert>
                  <AlertDescription>{notice}</AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya.lin@northstar.io"
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() =>
                      setNotice(
                        "Password reset is not configured yet. Please contact support."
                      )
                    }
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    required
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="size-4 accent-indigo-600"
                />
                Stay signed in for 7 days
              </label>

              <Button type="submit" className="h-12 w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
                {!isLoading ? <ArrowRight className="size-4" /> : null}
              </Button>
            </form>
          </div>

          <p className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              sign up
            </Link>
          </p>
        </AuthFormPanel>

        <MarketingPanel variant="signin" />
      </div>
    </AuthShell>
  );
}
