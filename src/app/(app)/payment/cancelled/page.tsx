import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResultPage } from "@/components/payments/payment-result";
import { FullPageLoader } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Payment cancelled",
  description: "Your LOOPWISE payment was cancelled before completion.",
};

export default function PaymentCancelledPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Checking payment result…" />}>
      <PaymentResultPage kind="cancelled" />
    </Suspense>
  );
}
