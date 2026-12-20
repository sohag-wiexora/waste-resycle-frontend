"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Tags } from "lucide-react";
import { RemoteImage } from "@/components/shared/remote-image";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { listPublicCategories } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { fadeDelayClass } from "@/lib/animation";

/**
 * Live catalogue section for the Services page. Categories and prices are
 * created by administrators in the backend — nothing here is hardcoded.
 */
export function ServiceCategories() {
  const query = useQuery({
    queryKey: ["public", "categories", "services"],
    queryFn: () => listPublicCategories({ page: 1, limit: 6 }),
  });

  if (query.isPending) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading live waste categories">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-border bg-white">
            <div className="h-40 w-full animate-pulse bg-limestone" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-2/3 animate-pulse rounded bg-limestone" />
              <div className="h-3 w-full animate-pulse rounded bg-limestone" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-limestone" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        title="Live categories are unavailable"
      />
    );
  }

  if (query.data.items.length === 0) {
    return (
      <EmptyState
        icon={<Tags className="size-5" />}
        title="No waste categories published yet"
        description="Categories and per-kg prices are managed by LOOPWISE administrators. Please check back soon."
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {query.data.items.map((category, index) => (
        <article
          key={category.id}
          className={`group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(22,59,50,0.05)] transition-shadow hover:shadow-md animate-fade-up ${fadeDelayClass(index)}`}
        >
          <div className="relative h-40 w-full overflow-hidden">
            <RemoteImage
              src={category.imageUrl}
              alt={`${category.name} waste category`}
              className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-heading text-lg font-semibold text-forest">{category.name}</h3>
              <span className="shrink-0 rounded-full bg-limestone px-2.5 py-1 font-mono text-xs font-medium text-forest">
                {formatMoney(category.pricePerKg)}/kg
              </span>
            </div>
            <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
              {category.description}
            </p>
            {category.acceptedWasteExamples.length > 0 && (
              <p className="mt-3 line-clamp-1 text-xs text-muted-foreground">
                <span className="font-medium text-carbon">Accepts:</span>{" "}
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
