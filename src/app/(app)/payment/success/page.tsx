import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResultPage } from "@/components/payments/payment-result";
import { FullPageLoader } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Payment result",
  description: "Server-verified status of your LOOPWISE payment.",
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Verifying payment…" />}>
      <PaymentResultPage kind="success" />
    </Suspense>
  );
}
