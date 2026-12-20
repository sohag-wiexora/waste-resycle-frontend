"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Plus, Search } from "lucide-react";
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
import { listCustomerRequests } from "@/lib/api";
import { formatDateOnly, formatDateTime, formatMoney } from "@/lib/format";
import { REQUEST_STATUSES, type RequestStatus } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest requests first" },
  { value: "createdAt:asc", label: "Oldest requests first" },
  { value: "preferredDate:asc", label: "Preferred date (soonest)" },
  { value: "preferredDate:desc", label: "Preferred date (latest)" },
  { value: "estimatedFee:desc", label: "Estimated fee (high to low)" },
  { value: "estimatedFee:asc", label: "Estimated fee (low to high)" },
  { value: "finalFee:desc", label: "Final fee (high to low)" },
  { value: "finalFee:asc", label: "Final fee (low to high)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

export default function CustomerRequestsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RequestStatus | typeof ALL>(ALL);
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
    queryKey: ["customer", "requests", { page, search, status, sort, startDate, endDate }],
    queryFn: () =>
      listCustomerRequests({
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
        eyebrow="Pickups"
        title="My pickup requests"
        description="Every request you have submitted, with live status and fee information."
        actions={
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/dashboard/request-pickup">
              <Plus className="size-4" aria-hidden="true" />
              Request a pickup
            </Link>
          </Button>
        }
      />

      <div className="mb-5 space-y-3 rounded-2xl border border-border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="requests-search" className="sr-only">
              Search requests
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="requests-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by request number…"
              className="h-10 border-input bg-white pl-9"
            />
          </div>
          <div className="sm:w-56">
            <label htmlFor="requests-status" className="sr-only">
              Filter by status
            </label>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as RequestStatus | typeof ALL);
                setPage(1);
              }}
            >
              <SelectTrigger id="requests-status" className="h-10 w-full border-input bg-white">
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
            id="requests-sort"
            label="Sort requests"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="sm:w-64"
          />
          <DateRangeFilter
            idPrefix="requests"
            label="Filter requests by created date range"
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
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Requests could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title={hasFilters ? "No requests match these filters" : "You have not requested a pickup yet"}
          description={
            hasFilters
              ? "Try clearing your search, dates or choosing a different status."
              : "Create your first pickup request and track it from review to recycling."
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
            ) : (
              <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                <Link href="/dashboard/request-pickup">Request a pickup</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead>Preferred pickup</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Fee</TableHead>
                  <TableHead>
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/requests/${request.id}`}
                        className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        {request.requestNumber}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">Created {formatDateTime(request.createdAt)}</p>
                    </TableCell>
                    <TableCell className="text-sm text-carbon">
                      {formatDateOnly(request.pickup.preferredDate)}
                      <p className="text-xs text-muted-foreground">
                        {request.pickup.confirmedDate
                          ? `Confirmed ${formatDateOnly(request.pickup.confirmedDate)}`
                          : "Not confirmed yet"}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm text-carbon">
                      {request.items.length} {request.items.length === 1 ? "category" : "categories"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="request" status={request.status} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="payment" status={request.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-carbon">
                      {request.finalFee === null ? (
                        <>
                          {formatMoney(request.estimatedFee)}
                          <span className="block text-[11px] font-normal text-muted-foreground">estimated</span>
                        </>
                      ) : (
                        formatMoney(request.finalFee)
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline" className="border-border bg-white text-forest">
                        <Link href={`/dashboard/requests/${request.id}`} aria-label={`Open request ${request.requestNumber}`}>
                          Details
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Requests pagination" />
        </>
      )}
    </>
  );
}
