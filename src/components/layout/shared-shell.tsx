"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FullPageLoader } from "@/lib/auth/guard";
import { useAuth } from "@/lib/auth/session";

/**
 * Shared authenticated shell for Assistant and Notifications. All roles use
 * these pages, so there is no RoleGuard here; the shell adapts its navigation
 * to the role returned by the backend.
 */
export function SharedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader label="Checking your session…" />;
  if (!user) return <FullPageLoader label="Redirecting…" />;
  return <DashboardShell role={user.role}>{children}</DashboardShell>;
}
