"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LOOPWISE page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-limestone px-4 py-16">
      <div role="alert" className="w-full max-w-lg rounded-3xl border border-border bg-white p-8 text-center shadow-[0_10px_40px_rgba(22,59,50,0.08)] sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-error-soft text-error">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6 text-error/80">Something went wrong</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest">
          We couldn&apos;t load this page
        </h1>
        <p className="mt-3 text-muted-foreground">
          An unexpected error occurred while rendering this screen. Your data is safe — try again or return home.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={reset} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
