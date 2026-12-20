"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Clock,
  MapPin,
  Recycle,
  Scale,
  Tags,
  Users,
  UsersRound,
} from "lucide-react";
import {
  CategoryWasteChart,
  MonthlyRequestsChart,
  MonthlyRevenueChart,
  MonthlyWasteChart,
  RecycledDonutChart,
  StatusDistributionChart,
} from "@/components/shared/charts";
import { PageHeader, SectionCard, StatCard } from "@/components/shared/page-header";
import { ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { getAdminAnalytics, getAdminDashboard } from "@/lib/api";
import { formatMoney, formatPercent, formatWeight } from "@/lib/format";
import { useAuth } from "@/lib/auth/session";

const QUICK_LINKS = [
  { href: "/admin/requests", label: "Review requests", description: "Approve, reject, reassign or cancel pickups", icon: ClipboardList },
  { href: "/admin/categories", label: "Waste categories", description: "Publish categories and per-kg prices", icon: Tags },
  { href: "/admin/operators", label: "Operators", description: "Create and manage field operator accounts", icon: Users },
  { href: "/admin/areas", label: "Service areas", description: "Control where pickups are offered", icon: MapPin },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useQuery({ queryKey: ["admin", "dashboard"], queryFn: getAdminDashboard });
  const analyticsQuery = useQuery({ queryKey: ["admin", "analytics"], queryFn: getAdminAnalytics });

  if (dashboardQuery.isPending) return <LoadingBlock rows={6} />;
  if (dashboardQuery.isError) {
    return (
      <>
        <PageHeader title="Admin dashboard" />
        <ErrorState
          error={dashboardQuery.error}
          onRetry={() => void dashboardQuery.refetch()}
          title="Dashboard data could not be loaded"
        />
      </>
    );
  }

  const d = dashboardQuery.data.dashboard;
  const charts = d.charts;
  const recycled = charts.recycledVsNonRecycled;
  const recycledPercent = formatPercent(recycled.recycledWeightGrams, recycled.totalProcessedWeightGrams);

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title={`Operations overview`}
        description={`Welcome${user?.name ? `, ${user.name}` : ""}. Live operational numbers across customers, operators, requests, payments and recycling.`}
        actions={
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/admin/requests?status=REQUESTED">
              <Clock className="size-4" aria-hidden="true" />
              Review pending requests
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customers"
          value={d.totalCustomers}
          hint="Registered customer accounts"
          icon={<UsersRound className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Operators"
          value={d.totalOperators}
          hint="Field operator accounts"
          icon={<Users className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Total requests"
          value={d.totalCollectionRequests}
          hint={`${d.pendingRequests} pending · ${d.scheduledPickups} scheduled`}
          icon={<ClipboardList className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Completed requests"
          value={d.completedRequests}
          hint="Recycling processed & closed"
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Waste collected"
          value={formatWeight(d.totalWasteCollectedGrams)}
          hint="Recorded actual weights"
          icon={<Scale className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Recycled waste"
          value={formatWeight(d.totalRecycledWasteGrams)}
          hint={`${recycledPercent} of processed weight`}
          icon={<Recycle className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Verified revenue"
          value={formatMoney(d.totalRevenueMinor)}
          hint="Paid payment records only"
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
        />
        <StatCard
          label="Pending review"
          value={d.pendingRequests}
          hint="Requests waiting for an administrator"
          icon={<Clock className="size-4" aria-hidden="true" />}
          className="border-[#efd9a8] bg-warning-soft"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <MonthlyRequestsChart data={charts.monthlyCollectionRequests ?? []} />
        <MonthlyRevenueChart data={charts.monthlyRevenue ?? []} />
        <CategoryWasteChart data={charts.wasteCategoryDistribution ?? []} />
        <StatusDistributionChart data={charts.requestStatusDistribution ?? []} />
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
          <>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-lg font-semibold text-forest">Deeper analytics</h2>
              <p className="text-xs text-muted-foreground">
                Last 12 months · {analyticsQuery.data.analytics.totals.totalRequests} total requests
              </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <MonthlyWasteChart data={analyticsQuery.data.analytics.monthlyWasteCollection ?? []} />
              <RecycledDonutChart data={analyticsQuery.data.analytics.recycledVsNonRecycled} />
            </div>
          </>
        )}
      </div>

      <div className="mt-6">
        <SectionCard title="Quick actions" description="Jump straight to the areas administrators manage.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group rounded-xl border border-border bg-white p-4 transition-colors hover:border-forest/35 hover:bg-limestone/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-forest text-lime" aria-hidden="true">
                    <Icon className="size-4" />
                  </span>
                  <span className="mt-3 flex items-center gap-1 font-heading text-sm font-semibold text-forest">
                    {link.label}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{link.description}</span>
                </Link>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
