"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { createCheckout } from "@/lib/orders";

interface CheckoutButtonProps {
  productId: string;
  className?: string;
}

export function CheckoutButton({ productId, className }: CheckoutButtonProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckout = async () => {
    if (isPending) return;
    if (!session?.user) {
      router.push("/login");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const result = await createCheckout(productId);
      if (!result.checkoutUrl) {
        throw new Error("Stripe did not return a checkout URL");
      }
      window.location.assign(result.checkoutUrl);
    } catch (checkoutError) {
      const message =
        checkoutError instanceof Error ? checkoutError.message : "Could not start checkout";
      setError(message);
      toast.error(message);
      setIsLoading(false);
    }
  };

  return (
    <div className={className}>
      <Button
        type="button"
        className="w-full"
        disabled={isPending || isLoading}
        onClick={() => void handleCheckout()}
      >
        {isLoading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ArrowRight className="size-4" />
        )}
        {isLoading ? "Starting checkout..." : "Buy now"}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
