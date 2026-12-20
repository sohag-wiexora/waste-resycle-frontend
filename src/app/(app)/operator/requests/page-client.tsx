"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { parseSortValue, SortSelect } from "@/components/shared/sort-select";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOperatorRequests } from "@/lib/api";
import { formatDateOnly, formatDateTime, formatWeight } from "@/lib/format";
import { REQUEST_STATUSES, TIME_SLOT_LABELS, type RequestStatus } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest requests first" },
  { value: "createdAt:asc", label: "Oldest requests first" },
  { value: "preferredDate:asc", label: "Preferred date (soonest)" },
  { value: "preferredDate:desc", label: "Preferred date (latest)" },
  { value: "estimatedFee:desc", label: "Estimated fee (high to low)" },
  { value: "estimatedFee:asc", label: "Estimated fee (low to high)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

function isRequestStatus(value: string | null): value is RequestStatus {
  return Boolean(value) && (REQUEST_STATUSES as readonly string[]).includes(value as string);
}

function OperatorRequestsContent() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const paramStatus: RequestStatus | typeof ALL = isRequestStatus(statusParam) ? statusParam : ALL;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  // A selection made in the dropdown overrides the URL filter until the URL changes again.
  const [statusOverride, setStatusOverride] = useState<{
    param: string | null;
    value: RequestStatus | typeof ALL;
  } | null>(null);
  const status = statusOverride && statusOverride.param === statusParam ? statusOverride.value : paramStatus;
  const setStatus = (value: RequestStatus | typeof ALL) => setStatusOverride({ param: statusParam, value });
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("createdAt:desc");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { sortBy, sortOrder } = parseSortValue(sort, "createdAt");

  const query = useQuery({
    queryKey: ["operator", "requests", { page, search, status, sort, startDate, endDate }],
    queryFn: () =>
      listOperatorRequests({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status === ALL ? undefined : status,
        sortBy,
        sortOrder,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
  });

  const hasFilters = Boolean(search) || status !== ALL || Boolean(startDate) || Boolean(endDate);

  return (
    <>
      <PageHeader
        eyebrow="Field operations"
        title="Assigned requests"
        description="Pickups assigned to you by a LOOPWISE administrator. Open a request to confirm its schedule, record the collection and log recycling."
      />

      <div className="mb-5 space-y-3 rounded-2xl border border-border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="operator-requests-search" className="sr-only">
              Search assigned requests
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="operator-requests-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by request number, customer name or phone…"
              className="h-10 border-input bg-white pl-9"
            />
          </div>
          <div className="sm:w-56">
            <label htmlFor="operator-requests-status" className="sr-only">
              Filter by status
            </label>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as RequestStatus | typeof ALL);
                setPage(1);
              }}
            >
              <SelectTrigger id="operator-requests-status" className="h-10 w-full border-input bg-white">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value={ALL}>All statuses</SelectItem>
                {REQUEST_STATUSES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SortSelect
            id="operator-requests-sort"
            label="Sort assigned requests"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="sm:w-64"
          />
          <DateRangeFilter
            idPrefix="operator-requests"
            label="Filter assigned requests by created date range"
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={(value) => {
              setStartDate(value);
              setPage(1);
            }}
            onEndDateChange={(value) => {
              setEndDate(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {query.isPending ? (
        <LoadingBlock rows={5} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Assigned requests could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title={hasFilters ? "No assigned requests match these filters" : "No requests are assigned to you yet"}
          description={
            hasFilters
              ? "Try clearing your search, dates or choosing a different status."
              : "When an administrator approves a request and assigns it to you, it will appear here with its pickup details."
          }
          action={
            hasFilters ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setStatus(ALL);
                  setStartDate("");
                  setEndDate("");
                  setPage(1);
                }}
              >
                Clear filters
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
                  <TableHead>Request &amp; customer</TableHead>
                  <TableHead>Pickup address</TableHead>
                  <TableHead>Preferred date</TableHead>
                  <TableHead>Categories &amp; weight</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((request) => {
                  const estimatedTotalGrams = request.items.reduce(
                    (sum, item) => sum + item.estimatedWeight,
                    0,
                  );
                  const categoryNames = request.items.map(
                    (item) => item.categoryNameSnapshot || item.categoryName,
                  );
                  return (
                    <TableRow key={request.id}>
                      <TableCell className="align-top">
                        <Link
                          href={`/operator/requests/${request.id}`}
                          className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {request.requestNumber}
                        </Link>
                        <p className="mt-0.5 text-sm font-medium text-carbon">{request.customer?.name ?? "Customer"}</p>
                        <p className="text-xs text-muted-foreground">
                          {request.customer?.phone ?? "No phone on file"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Created {formatDateTime(request.createdAt)}</p>
                      </TableCell>
                      <TableCell className="max-w-56 align-top text-sm text-carbon">
                        <p className="line-clamp-3" title={request.pickup.address}>
                          {request.pickup.address}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{request.pickup.city}</p>
                      </TableCell>
                      <TableCell className="align-top text-sm text-carbon">
                        <p className="font-medium">{formatDateOnly(request.pickup.preferredDate)}</p>
                        <p className="text-xs text-muted-foreground">
                          {TIME_SLOT_LABELS[request.pickup.preferredTimeSlot]}
                        </p>
                        {request.pickup.confirmedDate && (
                          <p className="mt-1 text-[11px] text-success">
                            Confirmed {formatDateOnly(request.pickup.confirmedDate)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="max-w-56 align-top text-sm text-carbon">
                        {request.items.length === 0 ? (
                          <span className="text-xs text-muted-foreground">No items</span>
                        ) : (
                          <>
                            <p className="line-clamp-2" title={categoryNames.join(", ")}>
                              {categoryNames.join(", ")}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Estimated weight:{" "}
                              <span className="font-medium text-carbon">
                                {formatWeight(estimatedTotalGrams)}
                              </span>
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {request.items.length} {request.items.length === 1 ? "category" : "categories"}
                            </p>
                          </>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <StatusBadge kind="request" status={request.status} />
                      </TableCell>
                      <TableCell className="align-top">
                        <StatusBadge kind="payment" status={request.paymentStatus} />
                      </TableCell>
                      <TableCell className="text-right align-top">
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
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Assigned requests pagination" />
        </>
      )}
    </>
  );
}

export default function OperatorRequestsPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={5} />}>
      <OperatorRequestsContent />
    </Suspense>
  );
}
