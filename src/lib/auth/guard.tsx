"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/session";
import type { Role } from "@/types/api";

export function FullPageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground" role="status">
      <Loader2 className="size-6 animate-spin text-forest" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/**
 * Client-side UX guard. The backend remains the sole authority on identity and
 * role: every API request is verified server-side with the Bearer JWT.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, status, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (loading) return;
    if (status === "unauthenticated") {
      const next = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    } else if (status === "inactive") {
      router.replace("/access-denied?reason=inactive");
    } else if (user?.role === "OPERATOR" && user.mustChangePassword && pathname !== "/operator/profile") {
      router.replace("/operator/profile?changePassword=1");
    }
  }, [loading, status, user, pathname, searchParams, router]);

  if (loading) return <FullPageLoader label="Checking your session…" />;
  if (status !== "active" || !user) return <FullPageLoader label="Redirecting…" />;
  if (user.role === "OPERATOR" && user.mustChangePassword && pathname !== "/operator/profile") {
    return <FullPageLoader label="Password change required…" />;
  }
  return <>{children}</>;
}

export function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== role) router.replace("/access-denied");
  }, [user, role, router]);

  if (!user || user.role !== role) return <FullPageLoader label="Checking permissions…" />;
  return <>{children}</>;
}
