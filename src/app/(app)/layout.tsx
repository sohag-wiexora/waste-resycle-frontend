import { Suspense } from "react";
import { AuthGuard, FullPageLoader } from "@/lib/auth/guard";

/** Authenticated layout: UX guard only — backend verifies every request. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader label="Checking your session…" />}>
      <AuthGuard>{children}</AuthGuard>
    </Suspense>
  );
}
