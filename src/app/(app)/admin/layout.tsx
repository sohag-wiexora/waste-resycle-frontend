import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/lib/auth/guard";

/**
 * Auth-gated workspace shell. RoleGuard is a client-side UX guard only; the
 * backend verifies every request. This segment is intentionally not prerendered
 * (the session is resolved in the browser), so it opts out of instant-navigation
 * validation instead of rendering protected content without a session.
 */
export const instant = false;

export const metadata: Metadata = {
  description: "Manage LOOPWISE categories, service areas, operators and pickup requests.",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="ADMIN">
      <DashboardShell role="ADMIN">{children}</DashboardShell>
    </RoleGuard>
  );
}
