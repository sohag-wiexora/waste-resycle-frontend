import { Suspense } from "react";
import { SharedShell } from "@/components/layout/shared-shell";
import { FullPageLoader } from "@/lib/auth/guard";

/**
 * Shared authenticated layout (Assistant, Notifications). It is intentionally
 * gated in the browser by `(app)/layout.tsx` + AuthGuard, so the segment opts
 * out of instant-navigation validation rather than dropping its children.
 * The Suspense boundary above the client shell keeps the prerender fallback
 * meaningful while the session resolves.
 */
export const instant = false;

export default function SharedLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader label="Loading your workspace…" />}>
      <SharedShell>{children}</SharedShell>
    </Suspense>
  );
}
