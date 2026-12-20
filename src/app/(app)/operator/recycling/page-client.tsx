"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownUp, Recycle, Search } from "lucide-react";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOperatorRecycling } from "@/lib/api";
import { formatDateOnly } from "@/lib/format";

const PAGE_SIZE = 10;

export default function OperatorRecyclingPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useQuery({
    queryKey: ["operator", "recycling", { page, search, sort }],
    queryFn: () =>
      listOperatorRecycling({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        sortBy: "updatedAt",
        sortOrder: sort === "newest" ? "desc" : "asc",
      }),
  });

  return (
    <>
      <PageHeader
        eyebrow="Recycling"
        title="Recycling tracker"
        description="Every assigned request with its recycling progress. Only PAID requests can receive recycling records, and processed records are locked."
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="recycling-search" className="sr-only">
            Search recycling requests
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="recycling-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by request number or customer…"
            className="h-10 border-input bg-white pl-9"
          />
        </div>
        <div className="sm:w-52">
          <label htmlFor="recycling-sort" className="sr-only">
            Sort recycling requests
          </label>
          <Select
            value={sort}
            onValueChange={(value) => {
              setSort(value as "newest" | "oldest");
              setPage(1);
            }}
          >
            <SelectTrigger id="recycling-sort" className="h-10 w-full border-input bg-white">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="newest">Recently updated first</SelectItem>
              <SelectItem value="oldest">Oldest update first</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isPending ? (
        <LoadingBlock rows={5} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Recycling records could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<Recycle className="size-5" />}
          title={search ? "No recycling requests match your search" : "No assigned requests yet"}
          description={
            search
              ? "Try a different request number or clear the search."
              : "Requests assigned to you will appear here. Collected pickups show their recycling progress after payment."
          }
          action={
            search ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => setSearchInput("")}
              >
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="min-w-52">Recycling progress</TableHead>
                  <TableHead>
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((request) => {
                  const r = request.recycling;
                  const percent = r.categoriesRequested > 0 ? Math.round((r.processedCategories / r.categoriesRequested) * 100) : 0;
                  return (
                    <TableRow key={request.id}>
                      <TableCell>
                        <Link
                          href={`/operator/requests/${request.id}`}
                          className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {request.requestNumber}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {request.pickup.confirmedDate
                            ? `Collected pickup ${formatDateOnly(request.pickup.confirmedDate)}`
                            : `Preferred ${formatDateOnly(request.pickup.preferredDate)}`}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-carbon">{request.customer?.name ?? "—"}</TableCell>
                      <TableCell>
                        <StatusBadge kind="request" status={request.status} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="payment" status={request.paymentStatus} />
                      </TableCell>
                      <TableCell>
                        {r.categoriesRequested === 0 ? (
                          <span className="text-xs text-muted-foreground">No categories</span>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-carbon">
                                {r.processedCategories}/{r.categoriesRequested} processed
                              </span>
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <ArrowDownUp className="size-3" aria-hidden="true" />
                                {r.allProcessed ? "All processed" : `${r.pendingCategories} pending`}
                              </span>
                            </div>
                            <Progress value={percent} className="h-1.5 bg-limestone" aria-label={`${percent}% of categories processed`} />
                            <p className="text-[11px] text-muted-foreground">
                              {r.recordedCategories} recorded · {r.processedCategories} processed
                            </p>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline" className="border-border bg-white text-forest">
                          <Link href={`/operator/requests/${request.id}`} aria-label={`Open request ${request.requestNumber}`}>
                            Open
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Recycling pagination" />
        </>
      )}
    </>
  );
}
