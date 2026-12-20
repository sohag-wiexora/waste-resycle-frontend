import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResultPage } from "@/components/payments/payment-result";
import { FullPageLoader } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Payment failed",
  description: "Your LOOPWISE payment did not complete.",
};

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Checking payment result…" />}>
      <PaymentResultPage kind="failed" />
    </Suspense>
  );
}
