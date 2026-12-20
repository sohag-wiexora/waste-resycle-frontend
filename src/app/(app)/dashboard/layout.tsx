import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  description: "Request waste pickups, manage payments and follow your recycling.",
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="CUSTOMER">
      <DashboardShell role="CUSTOMER">{children}</DashboardShell>
    </RoleGuard>
  );
}
