"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, Upload } from "lucide-react";
import { toast } from "react-toastify";

import { authClient, signUp } from "@/lib/auth-client";
import { uploadPublicImage } from "@/lib/products";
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

const PASSWORD_RULES = [
  { label: "Minimum 8 characters", test: (value: string) => value.length >= 8 },
  {
    label: "Includes uppercase and lowercase letters",
    test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value),
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Profile photo must be a PNG or JPG image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    setError(null);
    setPhoto(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("All fields are required.");
      return;
    }

    if (!PASSWORD_RULES.every((rule) => rule.test(password))) {
      setError("Password must meet the requirements listed below.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!agreed) {
      setError("Please agree to the Terms & Conditions and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.error) {
        const message = result.error.message || "Registration failed. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }

      if (photo) {
        try {
          const uploaded = await uploadPublicImage(photo);
          await authClient.updateUser({ image: uploaded.url });
        } catch {
          const message =
            "Account created, but your profile photo could not be uploaded. You can add it later in Profile Settings.";
          setNotice(message);
          toast.warning(message);
        }
      }

      toast.success("Account created successfully.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = "Registration failed. Please try again.";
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
            Create your account
          </h1>
          <p className="mt-3 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
            Join creators and product teams building on PixelMart.
          </p>

          <div className="mt-8 space-y-6">
            <GoogleButton
              onClick={() =>
                setNotice(
                  "Google sign-in is not configured for this deployment yet. Use email instead."
                )
              }
            />

            <AuthDivider label="or register with email" />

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

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Profile photo (optional)
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {photo ? photo.name : "PNG or JPG up to 2 MB"}
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 dark:border-zinc-800 dark:text-zinc-300">
                  <Upload className="size-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handlePhoto}
                    className="sr-only"
                    aria-label="Upload profile photo"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Lin"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya@studio.co"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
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
                <ul className="mt-3 space-y-2">
                  {PASSWORD_RULES.map((rule) => {
                    const met = rule.test(password);
                    return (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-2 text-xs ${met ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"}`}
                      >
                        <span
                          className={`flex size-4 items-center justify-center rounded-full border ${met ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                        >
                          {met ? <Check className="size-3" /> : null}
                        </span>
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  aria-label="Agree to terms and privacy policy"
                  className="mt-0.5 size-4 shrink-0 accent-indigo-600"
                />
                <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-medium text-indigo-600 underline dark:text-indigo-400"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-medium text-indigo-600 underline dark:text-indigo-400"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>

              <Button type="submit" className="h-12 w-full" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Create Account"}
                {!isLoading ? <ArrowRight className="size-4" /> : null}
              </Button>
            </form>
          </div>

          <p className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              sign in
            </Link>
          </p>
        </AuthFormPanel>

        <MarketingPanel variant="signup" />
      </div>
    </AuthShell>
  );
}
