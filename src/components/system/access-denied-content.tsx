"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldAlert, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AccessDeniedContent() {
  const searchParams = useSearchParams();
  const inactive = searchParams.get("reason") === "inactive";

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-error-soft text-error">
        {inactive ? <UserX className="size-7" aria-hidden="true" /> : <ShieldAlert className="size-7" aria-hidden="true" />}
      </div>
      <p className="eyebrow mt-6 text-error/80">403 · Access denied</p>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
        {inactive ? "Your account has been deactivated" : "This area is not available for your role"}
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        {inactive
          ? "Your LOOPWISE account is currently inactive, so business pages cannot be accessed. Please contact a LOOPWISE administrator to reactivate your account."
          : "Your account does not have permission to open this workspace. If you believe this is a mistake, contact a LOOPWISE administrator."}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {!inactive && (
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/login">Switch account</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="border-border bg-white text-forest">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
