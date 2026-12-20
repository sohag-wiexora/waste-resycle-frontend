"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  PlusCircle,
  Recycle,
  Scale,
} from "lucide-react";
import { CategoryWasteChart, MonthlyWasteChart, RecycledDonutChart, StatusDistributionChart } from "@/components/shared/charts";
import { PageHeader, SectionCard, StatCard } from "@/components/shared/page-header";
import { ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { getOperatorAnalytics, getOperatorDashboard } from "@/lib/api";
import { formatWeight } from "@/lib/format";
import { useAuth } from "@/lib/auth/session";

export default function OperatorDashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ["operator", "dashboard"],
    queryFn: getOperatorDashboard,
  });
  const analyticsQuery = useQuery({
    queryKey: ["operator", "analytics"],
    queryFn: getOperatorAnalytics,
  });

  if (dashboardQuery.isPending) return <LoadingBlock rows={6} />;
  if (dashboardQuery.isError) {
    return (
      <>
        <PageHeader title="Operator dashboard" />
        <ErrorState
          error={dashboardQuery.error}
          onRetry={() => void dashboardQuery.refetch()}
          title="Dashboard data could not be loaded"
        />
      </>
    );
  }

  const d = dashboardQuery.data.dashboard;
  const stats = d.collectionStatistics;

  return (
    <>
      <PageHeader
        eyebrow="Operator workspace"
        title={`Hello, ${user?.name?.split(" ")[0] ?? "operator"}`}
        description="Only requests assigned to you appear here. Confirm schedules, record collections and log recycling outcomes."
        actions={
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/operator/requests">
              <ClipboardList className="size-4" aria-hidden="true" />
              View assigned requests
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Newly assigned"
          value={d.newAssignedRequests}
          hint="Approved — schedule these pickups"
          icon={<PlusCircle className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Scheduled pickups"
          value={d.scheduledPickups}
          hint="Awaiting collection & weighing"
          icon={<CalendarClock className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Collected"
          value={d.collectedRequests}
          hint="Awaiting payment or recycling"
          icon={<PackageCheck className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Completed"
          value={d.completedRequests}
          hint="Recycling processed"
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <SectionCard title="Your workload" description="A snapshot of every request assigned to you.">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-limestone/60 p-4">
              <dt className="text-xs text-muted-foreground">Total assigned</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-forest">{stats.totalAssignedRequests}</dd>
            </div>
            <div className="rounded-xl bg-limestone/60 p-4">
              <dt className="text-xs text-muted-foreground">Total collected waste</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-forest">
                {formatWeight(stats.totalCollectedWeightGrams)}
              </dd>
            </div>
            <div className="rounded-xl bg-limestone/60 p-4">
              <dt className="text-xs text-muted-foreground">Average per collected request</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-forest">
                {formatWeight(stats.averageCollectedWeightGrams)}
              </dd>
            </div>
            <div className="rounded-xl bg-limestone/60 p-4">
              <dt className="text-xs text-muted-foreground">Recyclable weight processed</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-forest">
                {formatWeight(stats.recycledWeightGrams)}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild variant="outline" className="border-border bg-white text-forest">
              <Link href="/operator/requests?status=APPROVED">Schedule new pickups</Link>
            </Button>
            <Button asChild variant="outline" className="border-border bg-white text-forest">
              <Link href="/operator/requests?status=PAID">
                <Recycle className="size-4" aria-hidden="true" />
                Record recycling
              </Link>
            </Button>
            <Button asChild variant="ghost" className="text-forest hover:bg-limestone">
              <Link href="/operator/recycling">
                Recycling tracker
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Collection stats" description="Derived from your recorded collections and recycling.">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Scale className="size-4 text-forest" aria-hidden="true" /> Collected weight
              </span>
              <span className="font-medium text-carbon">{formatWeight(d.totalCollectedWasteWeightGrams)}</span>
            </li>
            <li className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Recycle className="size-4 text-forest" aria-hidden="true" /> Non-recycled weight
              </span>
              <span className="font-medium text-carbon">{formatWeight(stats.nonRecycledWeightGrams)}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <ClipboardList className="size-4 text-forest" aria-hidden="true" /> Total assigned requests
              </span>
              <span className="font-medium text-carbon">{d.totalAssignedRequests}</span>
            </li>
          </ul>
        </SectionCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <CategoryWasteChart data={d.wasteCategoryDistribution ?? []} />
        <StatusDistributionChart data={d.requestStatusDistribution ?? []} />
      </div>

      <div className="mt-6">
        {analyticsQuery.isPending ? (
          <LoadingBlock rows={2} />
        ) : analyticsQuery.isError ? (
          <ErrorState
            error={analyticsQuery.error}
            onRetry={() => void analyticsQuery.refetch()}
            title="Analytics could not be loaded"
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <MonthlyWasteChart data={analyticsQuery.data.analytics.monthlyWasteCollection ?? []} />
            <RecycledDonutChart data={analyticsQuery.data.analytics.recycledVsNonRecycled} />
          </div>
        )}
      </div>
    </>
  );
}
