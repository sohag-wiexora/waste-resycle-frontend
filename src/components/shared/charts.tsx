"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney, formatWeight } from "@/lib/format";
import type {
  MonthlyRevenueRow,
  MonthlyWasteRow,
  RecycledVsNonRecycled,
  RequestStatusRow,
  WasteByCategoryRow,
} from "@/types/api";
import { EmptyState } from "@/components/shared/states";

const COLORS = ["#163B32", "#2F6F5E", "#6FA08C", "#A8772A", "#A8543F", "#758078"];

function monthLabel(month: string): string {
  const [year, m] = month.split("-");
  if (!year || !m) return month;
  const date = new Date(Number(year), Number(m) - 1, 1);
  return date.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
}

function ChartShell({
  title,
  description,
  ariaLabel,
  children,
}: {
  title: string;
  description?: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="rounded-2xl border border-border bg-white p-5">
      <figcaption className="mb-4">
        <h3 className="font-heading text-base font-semibold text-forest">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </figcaption>
      <div role="img" aria-label={ariaLabel} className="h-64 w-full">
        {children}
      </div>
    </figure>
  );
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #E2E7E1",
  backgroundColor: "#FFFFFF",
  fontSize: 12,
};

export function MonthlyRequestsChart({
  data,
}: {
  data: Array<{ month: string; requests: number; totalWeightGrams: number }>;
}) {
  const hasData = data.some((row) => row.requests > 0);
  if (!hasData) {
    return (
      <ChartShell title="Monthly pickup requests" ariaLabel="Monthly pickup requests chart: no data yet">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">No pickup requests in the last 12 months.</p>
        </div>
      </ChartShell>
    );
  }
  return (
    <ChartShell
      title="Monthly pickup requests"
      description="Requests created per month"
      ariaLabel={`Monthly pickup requests bar chart. ${data.map((d) => `${monthLabel(d.month)}: ${d.requests} requests`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E1" vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} width={36} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name) => [
              String(value),
              name === "requests" ? "Requests" : "Weight (g)",
            ]}
            labelFormatter={(label) => monthLabel(String(label))}
          />
          <Bar dataKey="requests" fill="#163B32" radius={[6, 6, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function MonthlyWasteChart({ data }: { data: MonthlyWasteRow[] }) {
  const hasData = data.some((row) => row.totalWeightGrams > 0);
  if (!hasData) {
    return (
      <ChartShell title="Monthly collected waste" ariaLabel="Monthly collected waste chart: no data yet">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">No collected waste recorded in the last 12 months.</p>
        </div>
      </ChartShell>
    );
  }
  return (
    <ChartShell
      title="Monthly collected waste"
      description="Actual collected weight (kg) by collection month"
      ariaLabel={`Monthly collected waste bar chart. ${data.map((d) => `${monthLabel(d.month)}: ${formatWeight(d.totalWeightGrams)}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E1" vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} />
          <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000)} kg`} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} width={70} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [formatWeight(Number(value)), "Collected"]}
            labelFormatter={(label) => monthLabel(String(label))}
          />
          <Bar dataKey="totalWeightGrams" fill="#163B32" radius={[6, 6, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function MonthlyRevenueChart({ data }: { data: MonthlyRevenueRow[] }) {
  const hasData = data.some((row) => row.revenueMinor > 0);
  if (!hasData) {
    return (
      <ChartShell title="Monthly verified revenue" ariaLabel="Monthly verified revenue chart: no data yet">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">No verified payments in the last 12 months.</p>
        </div>
      </ChartShell>
    );
  }
  return (
    <ChartShell
      title="Monthly verified revenue"
      description="Paid payment records only (BDT)"
      ariaLabel={`Monthly verified revenue line chart. ${data.map((d) => `${monthLabel(d.month)}: ${formatMoney(d.revenueMinor)}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E1" vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} />
          <YAxis tickFormatter={(v: number) => `${Math.round(v / 100)}`} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} width={50} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [formatMoney(Number(value)), "Revenue"]}
            labelFormatter={(label) => monthLabel(String(label))}
          />
          <Line type="monotone" dataKey="revenueMinor" stroke="#2F6F5E" strokeWidth={2.5} dot={{ r: 3, fill: "#2F6F5E" }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function CategoryWasteChart({ data }: { data: WasteByCategoryRow[] }) {
  if (data.length === 0) {
    return (
      <ChartShell title="Collected waste by category" ariaLabel="Collected waste by category chart: no data yet">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">No collected waste by category yet.</p>
        </div>
      </ChartShell>
    );
  }
  return (
    <ChartShell
      title="Collected waste by category"
      description="Actual collected weight per category"
      ariaLabel={`Collected waste by category chart. ${data.map((d) => `${d.categoryName}: ${formatWeight(d.totalWeightGrams)}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E1" horizontal={false} />
          <XAxis type="number" tickFormatter={(v: number) => `${Math.round(v / 1000)} kg`} tick={{ fontSize: 11, fill: "#5C6860" }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="categoryName" width={110} tick={{ fontSize: 11, fill: "#202A26" }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatWeight(Number(value)), "Weight"]} />
          <Bar dataKey="totalWeightGrams" fill="#2F6F5E" radius={[0, 6, 6, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function StatusDistributionChart({ data }: { data: RequestStatusRow[] }) {
  const rows = data.filter((row) => row.count > 0);
  if (rows.length === 0) {
    return (
      <ChartShell title="Request status distribution" ariaLabel="Request status distribution chart: no data yet">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">No requests yet.</p>
        </div>
      </ChartShell>
    );
  }
  return (
    <ChartShell
      title="Request status distribution"
      description="Every request status is tracked separately"
      ariaLabel={`Request status distribution chart. ${rows.map((d) => `${d.status}: ${d.count}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="count" nameKey="status" innerRadius={52} outerRadius={86} paddingAngle={2}>
            {rows.map((row, index) => (
              <Cell key={row.status} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => String(value).replace(/_/g, " ")} />
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function RecycledDonutChart({ data }: { data: RecycledVsNonRecycled }) {
  const rows = [
    { name: "Recyclable weight", value: data.recycledWeightGrams, fill: "#2F6F5E" },
    { name: "Non-recyclable weight", value: data.nonRecycledWeightGrams, fill: "#A8772A" },
  ];
  const hasData = data.totalProcessedWeightGrams > 0;
  return (
    <ChartShell
      title="Recycled vs non-recycled"
      description="From PROCESSED recycling records only"
      ariaLabel={`Recycled versus non-recycled chart. Recyclable: ${formatWeight(data.recycledWeightGrams)}, non-recyclable: ${formatWeight(data.nonRecycledWeightGrams)}.`}
    >
      {hasData ? (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={2}>
              {rows.map((row) => (
                <Cell key={row.name} fill={row.fill} />
              ))}
            </Pie>
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatWeight(Number(value))} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex h-full items-center justify-center">
          <EmptyState title="No processed recycling yet" className="border-0 bg-transparent py-4" />
        </div>
      )}
    </ChartShell>
  );
}
