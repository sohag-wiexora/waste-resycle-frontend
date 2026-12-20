import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  description: "Manage assigned pickups, collections and recycling records.",
};

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="OPERATOR">
      <DashboardShell role="OPERATOR">{children}</DashboardShell>
    </RoleGuard>
  );
}
