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
import { listAdminRequests } from "@/lib/api";
import { formatDateOnly, formatDateTime, formatMoney } from "@/lib/format";
import { PAYMENT_STATUSES, REQUEST_STATUSES, type PaymentStatus, type RequestStatus } from "@/types/api";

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
  { value: "status:asc", label: "Status (A–Z)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

function isRequestStatus(value: string | null): value is RequestStatus {
  return Boolean(value) && (REQUEST_STATUSES as readonly string[]).includes(value as string);
}

function AdminRequestsContent() {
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
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | typeof ALL>(ALL);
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
    queryKey: ["admin", "requests", { page, search, status, paymentStatus, sort, startDate, endDate }],
    queryFn: () =>
      listAdminRequests({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status === ALL ? undefined : status,
        paymentStatus: paymentStatus === ALL ? undefined : paymentStatus,
        sortBy,
        sortOrder,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
  });

  const hasFilters =
    Boolean(search) || status !== ALL || paymentStatus !== ALL || Boolean(startDate) || Boolean(endDate);

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Pickup requests"
        description="Review every request across all customers and operators. Approve and assign, reject, reassign or cancel requests before collection."
      />

      <div className="mb-5 space-y-3 rounded-2xl border border-border bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="admin-requests-search" className="sr-only">
              Search requests
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="admin-requests-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by request number, customer name, phone or email…"
              className="h-10 border-input bg-white pl-9"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[26rem]">
            <div>
              <label htmlFor="admin-requests-status" className="sr-only">
                Filter by request status
              </label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value as RequestStatus | typeof ALL);
                  setPage(1);
                }}
              >
                <SelectTrigger id="admin-requests-status" className="h-10 w-full border-input bg-white">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value={ALL}>All request statuses</SelectItem>
                  {REQUEST_STATUSES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="admin-requests-payment" className="sr-only">
                Filter by payment status
              </label>
              <Select
                value={paymentStatus}
                onValueChange={(value) => {
                  setPaymentStatus(value as PaymentStatus | typeof ALL);
                  setPage(1);
                }}
              >
                <SelectTrigger id="admin-requests-payment" className="h-10 w-full border-input bg-white">
                  <SelectValue placeholder="All payments" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value={ALL}>All payment statuses</SelectItem>
                  {PAYMENT_STATUSES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SortSelect
            id="admin-requests-sort"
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
            idPrefix="admin-requests"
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
        <LoadingBlock rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Requests could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title={hasFilters ? "No requests match these filters" : "No pickup requests yet"}
          description={
            hasFilters
              ? "Try clearing the search or choosing different status filters."
              : "When customers submit pickup requests they will appear here for review and assignment."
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
                  setPaymentStatus(ALL);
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
                  <TableHead>Request & customer</TableHead>
                  <TableHead>Operator</TableHead>
                  <TableHead>Pickup</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Final fee</TableHead>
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
                        href={`/admin/requests/${request.id}`}
                        className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {request.requestNumber}
                      </Link>
                      <p className="mt-0.5 text-sm text-carbon">{request.customer?.name ?? "Customer"}</p>
                      <p className="text-xs text-muted-foreground">
                        {request.customer?.phone ?? request.customer?.email ?? "No contact details"}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm text-carbon">
                      {request.assignedOperator ? (
                        <>
                          <p className="font-medium">{request.assignedOperator.name}</p>
                          <p className="text-xs text-muted-foreground">{request.assignedOperator.phone ?? request.assignedOperator.email ?? ""}</p>
                        </>
                      ) : (
                        <span className="rounded-full border border-dashed border-[#d0a95e] bg-warning-soft px-2.5 py-0.5 text-[11px] font-medium text-warning">
                          Unassigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-carbon">
                      {formatDateOnly(request.pickup.preferredDate)}
                      <p className="text-xs text-muted-foreground">
                        {request.pickup.confirmedDate
                          ? `Confirmed ${formatDateOnly(request.pickup.confirmedDate)}`
                          : "Not confirmed"}
                      </p>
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
                      <span className="block text-[11px] font-normal text-muted-foreground">
                        {formatDateTime(request.createdAt)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline" className="border-border bg-white text-forest">
                        <Link href={`/admin/requests/${request.id}`} aria-label={`Manage request ${request.requestNumber}`}>
                          Manage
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

export default function AdminRequestsPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={6} />}>
      <AdminRequestsContent />
    </Suspense>
  );
}
