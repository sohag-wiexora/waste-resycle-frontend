"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Leaf, Search, Weight } from "lucide-react";
import { RequestPickupCta } from "@/components/public/request-pickup-cta";
import { RemoteImage } from "@/components/shared/remote-image";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { Pagination } from "@/components/shared/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getPublicCategory, listPublicCategories } from "@/lib/api";
import { formatMoney, formatWeight } from "@/lib/format";
import { fadeDelayClass } from "@/lib/animation";

const PAGE_SIZE = 9;

function WasteCategoriesContent({
  initialSearch,
  initialCategory,
}: {
  initialSearch: string;
  initialCategory: string | null;
}) {
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch.trim());
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(initialCategory);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useQuery({
    queryKey: ["public", "categories", { page, search }],
    queryFn: () => listPublicCategories({ page, limit: PAGE_SIZE, search: search || undefined }),
  });

  const detailQuery = useQuery({
    queryKey: ["public", "category", selectedId],
    queryFn: () => getPublicCategory(selectedId as string),
    enabled: Boolean(selectedId),
  });

  return (
    <>
      <section className="border-b border-border bg-forest py-14 text-limestone">
        <div className="container-page">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow text-lime">Waste categories</p>
              <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                What we collect and what it costs
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-limestone/85">
                Prices are shown per kilogram and are set by LOOPWISE administrators. Your final fee is calculated by the
                server from the actual weights recorded at collection.
              </p>
            </div>
            <RequestPickupCta
              className="shrink-0 bg-lime text-forest hover:bg-[#d6ec8a] focus-visible:ring-lime"
            />
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="category-search" className="sr-only">
              Search waste categories
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="category-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search categories or accepted items…"
              className="h-10 w-full border-border bg-white pl-9"
            />
          </div>
          {query.data && !query.isError && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {query.data.meta.total} {query.data.meta.total === 1 ? "category" : "categories"} available
            </p>
          )}
        </div>

        {query.isPending ? (
          <CardGridSkeleton count={6} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Categories could not be loaded" />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            icon={<Leaf className="size-5" />}
            title={search ? "No categories match your search" : "No waste categories are published yet"}
            description={
              search
                ? "Try a different term, or clear the search to see every published category."
                : "LOOPWISE administrators have not published any active categories. Please check back soon."
            }
            action={
              search ? (
                <Button type="button" variant="outline" onClick={() => setSearchInput("")}>
                  Clear search
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {query.data.items.map((category, index) => (
                <article
                  key={category.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(22,59,50,0.05)] transition-shadow hover:shadow-md animate-fade-up ${fadeDelayClass(index)}`}
                >
                  <div className="h-44 w-full overflow-hidden">
                    <RemoteImage
                      src={category.imageUrl}
                      alt={`${category.name} — accepted recyclable waste`}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-heading text-lg font-semibold text-forest">{category.name}</h2>
                      <span className="shrink-0 rounded-full bg-forest px-2.5 py-1 font-mono text-xs font-medium text-limestone">
                        {formatMoney(category.pricePerKg)}/kg
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {category.description}
                    </p>
                    {category.acceptedWasteExamples.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {category.acceptedWasteExamples.slice(0, 3).map((example) => (
                          <Badge key={example} variant="secondary" className="bg-limestone font-normal text-carbon">
                            {example}
                          </Badge>
                        ))}
                        {category.acceptedWasteExamples.length > 3 && (
                          <Badge variant="secondary" className="bg-limestone font-normal text-muted-foreground">
                            +{category.acceptedWasteExamples.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}
                    <div className="mt-5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full border-border bg-white text-forest hover:bg-limestone"
                        onClick={() => setSelectedId(category.id)}
                      >
                        View details
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <Pagination meta={query.data.meta} onPageChange={setPage} label="Categories pagination" />
          </>
        )}
      </section>

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-white sm:max-w-lg">
          {detailQuery.isPending ? (
            <div className="space-y-3 py-6" role="status" aria-label="Loading category details">
              <div className="h-44 w-full animate-pulse rounded-xl bg-limestone" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-limestone" />
              <div className="h-3 w-full animate-pulse rounded bg-limestone" />
            </div>
          ) : detailQuery.isError ? (
            <div className="py-4">
              <ErrorState error={detailQuery.error} onRetry={() => void detailQuery.refetch()} title="Category details unavailable" />
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl text-forest">{detailQuery.data.category.name}</DialogTitle>
                <DialogDescription>
                  Published category · {formatMoney(detailQuery.data.category.pricePerKg)} per kg
                </DialogDescription>
              </DialogHeader>
              <div className="overflow-hidden rounded-xl">
                <RemoteImage
                  src={detailQuery.data.category.imageUrl}
                  alt={`${detailQuery.data.category.name} — accepted recyclable waste`}
                  className="h-48 w-full"
                />
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{detailQuery.data.category.description}</p>
              {detailQuery.data.category.acceptedWasteExamples.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-carbon">
                    <Weight className="size-4 text-forest" aria-hidden="true" />
                    Accepted item examples
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {detailQuery.data.category.acceptedWasteExamples.map((example) => (
                      <li key={example} className="rounded-full border border-border bg-limestone px-2.5 py-1 text-xs text-carbon">
                        {example}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="rounded-lg bg-limestone px-3 py-2 text-xs text-muted-foreground">
                Example: 1 kg of this category would be charged at {formatMoney(detailQuery.data.category.pricePerKg)} —
                about {formatWeight(1000)}. The server calculates the exact fee from the actual collected weight.
              </p>
              <RequestPickupCta
                label="Request Pickup"
                className="w-full bg-forest text-limestone hover:bg-[#1e4a3f]"
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Reads `?search=` and `?category=` (used by footer category links and the
 * "Learn More" cards) and remounts the view with those initial values when the
 * query string changes, so no state has to be synchronised inside an effect.
 */
function WasteCategoriesWithParams() {
  const searchParams = useSearchParams();
  const searchParam = searchParams.get("search") ?? "";
  const categoryParam = searchParams.get("category");
  return (
    <WasteCategoriesContent
      key={`${searchParam}::${categoryParam ?? ""}`}
      initialSearch={searchParam}
      initialCategory={categoryParam}
    />
  );
}

export default function WasteCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-12" role="status" aria-label="Loading waste categories">
          <CardGridSkeleton count={6} />
        </div>
      }
    >
      <WasteCategoriesWithParams />
    </Suspense>
  );
}
