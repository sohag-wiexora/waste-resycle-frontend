"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Plus,
  Recycle,
  Scale,
} from "lucide-react";
import { PageHeader, SectionCard, StatCard } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCustomerDashboard } from "@/lib/api";
import { formatDateTime, formatMoney, formatWeight } from "@/lib/format";
import { useAuth } from "@/lib/auth/session";

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["customer", "dashboard"],
    queryFn: getCustomerDashboard,
  });

  if (query.isPending) return <LoadingBlock rows={5} />;
  if (query.isError) {
    return (
      <>
        <PageHeader title="Dashboard" description="Your pickup requests, collections and payments at a glance." />
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Dashboard data could not be loaded" />
      </>
    );
  }

  const d = query.data.dashboard;
  const recent = d.recentRequests ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Customer workspace"
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "there"}`}
        description="Track your waste pickups from request to recycling, and settle fees securely."
        actions={
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/dashboard/request-pickup">
              <Plus className="size-4" aria-hidden="true" />
              Request a pickup
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total requests"
          value={d.totalRequests}
          hint="Every pickup request you have submitted"
          icon={<ClipboardList className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Pending requests"
          value={d.pendingRequests}
          hint="Awaiting approval, pickup or payment"
          icon={<Clock className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Scheduled pickups"
          value={d.scheduledPickups}
          hint="Confirmed by your operator"
          icon={<CalendarClock className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Completed collections"
          value={d.completedCollections}
          hint="Requests with actual weights recorded"
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Waste collected (paid)"
          value={formatWeight(d.totalWasteCollectedGrams)}
          hint="Actual weight on paid requests"
          icon={<Scale className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Amount paid"
          value={formatMoney(d.totalAmountPaidMinor)}
          hint="Server-verified payments only"
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <SectionCard
          title="Recent requests"
          description="Your latest pickup requests and their current status."
          actions={
            <Button asChild variant="outline" size="sm" className="border-border bg-white text-forest">
              <Link href="/dashboard/requests">
                View all
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        >
          {recent.length === 0 ? (
            <EmptyState
              icon={<Recycle className="size-5" />}
              title="No pickup requests yet"
              description="Request your first doorstep pickup and we will connect you with a verified field operator."
              action={
                <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                  <Link href="/dashboard/request-pickup">Request a pickup</Link>
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request</TableHead>
                    <TableHead>Preferred pickup</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Final fee</TableHead>
                    <TableHead>
                      <span className="sr-only">Open</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.slice(0, 6).map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <Link
                          href={`/dashboard/requests/${request.id}`}
                          className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        >
                          {request.requestNumber}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateTime(request.createdAt)}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-carbon">
                        {request.pickup.confirmedDate ? "Confirmed" : "Preferred"} ·{" "}
                        {new Date(
                          request.pickup.confirmedDate ?? request.pickup.preferredDate,
                        ).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge kind="request" status={request.status} />
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium text-carbon">
                        {request.finalFee === null ? formatMoney(request.estimatedFee) + " est." : formatMoney(request.finalFee)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="ghost" className="text-forest hover:bg-limestone">
                          <Link href={`/dashboard/requests/${request.id}`} aria-label={`Open request ${request.requestNumber}`}>
                            <ArrowRight className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Status overview" description="Where your requests stand right now.">
          {d.requestStatusOverview.filter((row) => row.count > 0).length === 0 ? (
            <p className="text-sm text-muted-foreground">Status counts will appear once you have requests.</p>
          ) : (
            <ul className="space-y-2.5">
              {d.requestStatusOverview
                .filter((row) => row.count > 0)
                .map((row) => (
                  <li key={row.status} className="flex items-center justify-between gap-3 rounded-xl bg-limestone/60 px-3 py-2.5">
                    <StatusBadge kind="request" status={row.status} />
                    <span className="font-mono text-sm font-semibold text-forest">{row.count}</span>
                  </li>
                ))}
            </ul>
          )}
          <div className="mt-5 rounded-xl border border-[#c5dced] bg-info-soft p-3.5 text-xs leading-relaxed text-info">
            Requests are reviewed by a LOOPWISE administrator, then assigned to an operator who confirms your pickup
            schedule.
          </div>
        </SectionCard>
      </div>
    </>
  );
}
