"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, ExternalLink, ReceiptText, Search } from "lucide-react";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { parseSortValue, SortSelect } from "@/components/shared/sort-select";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCustomerPayment, listCustomerPayments } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/format";
import { PAYMENT_RECORD_STATUSES, type PaymentRecordStatus } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest payments first" },
  { value: "createdAt:asc", label: "Oldest payments first" },
  { value: "paidAt:desc", label: "Recently paid first" },
  { value: "amount:desc", label: "Amount (high to low)" },
  { value: "amount:asc", label: "Amount (low to high)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

export default function CustomerPaymentsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<PaymentRecordStatus | typeof ALL>(ALL);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
    queryKey: ["customer", "payments", { page, search, status, sort, startDate, endDate }],
    queryFn: () =>
      listCustomerPayments({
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

  const detailQuery = useQuery({
    queryKey: ["customer", "payment", selectedId],
    queryFn: () => getCustomerPayment(selectedId as string),
    enabled: Boolean(selectedId),
  });

  return (
    <>
      <PageHeader
        eyebrow="Billing"
        title="Payments"
        description="Every payment attempt made for your pickup requests, with server-verified status."
      />

      <div className="mb-5 space-y-3 rounded-2xl border border-border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="payments-search" className="sr-only">
              Search payments
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="payments-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by transaction ID or request number…"
              className="h-10 border-input bg-white pl-9"
            />
          </div>
          <div className="sm:w-52">
            <label htmlFor="payments-status" className="sr-only">
              Filter by payment status
            </label>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as PaymentRecordStatus | typeof ALL);
                setPage(1);
              }}
            >
              <SelectTrigger id="payments-status" className="h-10 w-full border-input bg-white">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value={ALL}>All statuses</SelectItem>
                {PAYMENT_RECORD_STATUSES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SortSelect
            id="payments-sort"
            label="Sort payments"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="sm:w-64"
          />
          <DateRangeFilter
            idPrefix="payments"
            label="Filter payments by created date range"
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
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Payments could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="size-5" />}
          title={hasFilters ? "No payments match these filters" : "No payments yet"}
          description={
            hasFilters
              ? "Try clearing the search, dates or choosing a different status."
              : "Once a collected request is awaiting payment, your payment sessions and receipts will appear here."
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
                <Link href="/dashboard/requests">View my requests</Link>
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
                  <TableHead>Transaction</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-xs text-carbon">{payment.transactionId}</TableCell>
                    <TableCell className="text-sm text-carbon">
                      {payment.requestNumber ? (
                        <Link
                          href={`/dashboard/requests/${payment.requestId}`}
                          className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {payment.requestNumber}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">{payment.requestId}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="payment" status={payment.status} />
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-carbon">
                      {formatMoney(payment.amount, payment.currency)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{payment.method ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDateTime(payment.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="border-border bg-white text-forest"
                        onClick={() => setSelectedId(payment.id)}
                      >
                        Receipt
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Payments pagination" />
        </>
      )}

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-forest">
              <ReceiptText className="size-5" aria-hidden="true" />
              Payment receipt
            </DialogTitle>
            <DialogDescription>
              Authoritative payment record from the LOOPWISE server.
            </DialogDescription>
          </DialogHeader>
          {detailQuery.isPending ? (
            <div className="space-y-3 py-4" role="status" aria-label="Loading payment details">
              <div className="h-5 w-1/2 animate-pulse rounded bg-limestone" />
              <div className="h-4 w-full animate-pulse rounded bg-limestone" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-limestone" />
            </div>
          ) : detailQuery.isError ? (
            <ErrorState
              error={detailQuery.error}
              onRetry={() => void detailQuery.refetch()}
              title="Payment details unavailable"
            />
          ) : (
            (() => {
              const payment = detailQuery.data.payment;
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-limestone p-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-heading text-2xl font-bold text-forest">
                        {formatMoney(payment.amount, payment.currency)}
                      </p>
                    </div>
                    <StatusBadge kind="payment" status={payment.status} />
                  </div>
                  <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Transaction ID</dt>
                      <dd className="mt-0.5 break-all font-mono text-xs text-carbon">{payment.transactionId}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Gateway</dt>
                      <dd className="mt-0.5 text-carbon">{payment.gatewayName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Request</dt>
                      <dd className="mt-0.5 text-carbon">
                        {payment.request ? (
                          <Link
                            href={`/dashboard/requests/${payment.request.id}`}
                            onClick={() => setSelectedId(null)}
                            className="font-mono text-xs font-semibold text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {payment.request.requestNumber}
                          </Link>
                        ) : (
                          payment.requestNumber ?? "—"
                        )}
                        {payment.request && (
                          <span className="ml-2 inline-flex gap-1">
                            <StatusBadge kind="request" status={payment.request.status} />
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Method</dt>
                      <dd className="mt-0.5 text-carbon">{payment.method ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Created</dt>
                      <dd className="mt-0.5 text-carbon">{formatDateTime(payment.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Paid at</dt>
                      <dd className="mt-0.5 text-carbon">{formatDateTime(payment.paidAt)}</dd>
                    </div>
                    {payment.gatewayValidationReference && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs uppercase tracking-wide text-muted-foreground">Validation reference</dt>
                        <dd className="mt-0.5 break-all font-mono text-xs text-carbon">
                          {payment.gatewayValidationReference}
                        </dd>
                      </div>
                    )}
                    {payment.failureReason && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs uppercase tracking-wide text-muted-foreground">Failure reason</dt>
                        <dd className="mt-1 rounded-lg border border-error/20 bg-error-soft px-3 py-2 text-error">
                          {payment.failureReason}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {payment.status === "PENDING" && payment.gatewayPageUrl && (
                    <Button asChild className="w-full bg-lime text-forest hover:bg-[#d6ec8a]">
                      <a href={payment.gatewayPageUrl}>
                        Continue to payment page
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                    </Button>
                  )}
                  {payment.status === "PAID" && (
                    <p className="rounded-lg border border-[#bfe0cd] bg-success-soft px-3 py-2 text-xs text-success">
                      This payment was verified by the server. Your request is now marked paid.
                    </p>
                  )}
                  {payment.status === "PENDING" && !payment.gatewayPageUrl && (
                    <p className="rounded-lg border border-[#efd9a8] bg-warning-soft px-3 py-2 text-xs text-warning">
                      This payment session is still pending. Open the request to start or resume the secure payment
                      page.
                    </p>
                  )}
                </div>
              );
            })()
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
