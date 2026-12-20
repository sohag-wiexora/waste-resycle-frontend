import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center bg-limestone px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-white p-8 text-center shadow-[0_10px_40px_rgba(22,59,50,0.08)] sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-forest text-lime">
          <Compass className="size-7" aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6 text-forest/70">404 · Page not found</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest">
          This page has been recycled
        </h1>
        <p className="mt-3 text-muted-foreground">
          The page you were looking for does not exist, or it may have moved. Let&apos;s get you back on track.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </Button>
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/waste-categories">
              <Search className="size-4" aria-hidden="true" />
              Browse waste categories
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
