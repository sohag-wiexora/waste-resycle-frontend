import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessDeniedContent } from "@/components/system/access-denied-content";
import { FullPageLoader } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Access denied",
  description: "You do not have access to this LOOPWISE area.",
};

export default function AccessDeniedPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <AccessDeniedContent />
    </Suspense>
  );
}
