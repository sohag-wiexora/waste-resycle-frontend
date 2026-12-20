"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Tag } from "lucide-react";
import { RemoteImage } from "@/components/shared/remote-image";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { listPublicAreas, listPublicCategories } from "@/lib/api";
import { formatMoney } from "@/lib/format";

export function FeaturedCategories() {
  const query = useQuery({
    queryKey: ["public", "categories", "featured"],
    queryFn: () => listPublicCategories({ page: 1, limit: 3 }),
  });

  if (query.isPending) return <CardGridSkeleton count={3} />;
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Live categories are unavailable" />;
  }
  if (query.data.items.length === 0) {
    return (
      <EmptyState
        title="No waste categories published yet"
        description="Categories and per-kg prices are managed by LOOPWISE administrators. Please check back soon."
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {query.data.items.map((category) => (
        <article key={category.id} className="group overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(22,59,50,0.05)] transition-shadow hover:shadow-md">
          <div className="relative h-44 w-full overflow-hidden">
            <RemoteImage
              src={category.imageUrl}
              alt={`${category.name} waste category`}
              className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-heading text-lg font-semibold text-forest">{category.name}</h3>
              <span className="shrink-0 rounded-full bg-limestone px-2.5 py-1 font-mono text-xs font-medium text-forest">
                {formatMoney(category.pricePerKg)}/kg
              </span>
            </div>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{category.description}</p>
            {category.acceptedWasteExamples.length > 0 && (
              <p className="mt-3 line-clamp-1 text-xs text-muted-foreground">
                <span className="font-medium text-carbon">Examples:</span>{" "}
                {category.acceptedWasteExamples.slice(0, 4).join(", ")}
              </p>
            )}
            <div className="mt-4 border-t border-border pt-4">
              <Link
                href={`/waste-categories?category=${encodeURIComponent(category.id)}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                aria-label={`Learn more about ${category.name}`}
              >
                Learn More
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function CoverageAreas() {
  const query = useQuery({
    queryKey: ["public", "areas", "home"],
    queryFn: () => listPublicAreas({ page: 1, limit: 8 }),
  });

  if (query.isPending) {
    return (
      <div className="flex flex-wrap gap-2" role="status" aria-label="Loading service areas">
        {Array.from({ length: 6 }).map((_, index) => (
          <span key={index} className="h-9 w-36 animate-pulse rounded-full bg-white/70" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return (
      <p className="text-sm text-limestone/75">
        Service area list is temporarily unavailable.{" "}
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="font-medium text-lime underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
        >
          Try again
        </button>
      </p>
    );
  }
  if (query.data.items.length === 0) {
    return <p className="text-sm text-limestone/75">Active service areas will appear here once published by the LOOPWISE team.</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2.5">
      {query.data.items.map((area) => (
        <li
          key={area.id}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm text-limestone"
        >
          <MapPin className="size-3.5 text-lime" aria-hidden="true" />
          {area.areaName}
          <span className="text-limestone/60">· {area.cityOrDistrict}</span>
        </li>
      ))}
    </ul>
  );
}

export function PublicCatalogue() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
        <Link href="/waste-categories">
          <Tag className="size-4" aria-hidden="true" />
          Browse categories & prices
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
