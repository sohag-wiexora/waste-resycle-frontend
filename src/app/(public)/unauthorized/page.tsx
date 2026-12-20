import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sign in required",
  description: "You need to sign in to access this page.",
};

export default function UnauthorizedPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-forest text-lime">
        <LockKeyhole className="size-7" aria-hidden="true" />
      </div>
      <p className="eyebrow mt-6 text-forest/70">401 · Authentication required</p>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
        Please sign in to continue
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        This page belongs to your LOOPWISE workspace. Sign in with your account and we will take you to the right
        place.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline" className="border-border bg-white text-forest">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
