"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  CircleX,
  Clock,
  CreditCard,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { getCustomerRequest, listCustomerPayments } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Payment, RequestDetail } from "@/types/api";

type ResultKind = "success" | "failed" | "cancelled";

const COPY: Record<ResultKind, { eyebrow: string; heading: string; pendingTitle: string }> = {
  success: {
    eyebrow: "Payment result",
    heading: "Verifying your payment",
    pendingTitle: "Verification is still in progress",
  },
  failed: {
    eyebrow: "Payment result",
    heading: "Payment did not complete",
    pendingTitle: "Checking the latest payment status",
  },
  cancelled: {
    eyebrow: "Payment result",
    heading: "Payment was cancelled",
    pendingTitle: "Checking the latest payment status",
  },
};

function isPaid(request: RequestDetail | null, payment: Payment | null): boolean {
  if (payment?.status === "PAID") return true;
  if (request && (request.paymentStatus === "PAID" || request.status === "PAID" || request.status === "COMPLETED")) {
    return true;
  }
  return false;
}

export function PaymentResultView({ kind }: { kind: ResultKind }) {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId");
  const transactionId = searchParams.get("transactionId");
  const reason = searchParams.get("reason");
  const [autoChecks, setAutoChecks] = useState(0);
  const ref = useRef({ checks: 0 });

  const requestQuery = useQuery({
    queryKey: ["payment-result", "request", requestId],
    queryFn: () => getCustomerRequest(requestId as string),
    enabled: Boolean(requestId),
  });

  const paymentQuery = useQuery({
    queryKey: ["payment-result", "payments", transactionId],
    queryFn: () => listCustomerPayments({ search: transactionId as string, page: 1, limit: 10 }),
    enabled: Boolean(transactionId),
  });

  const request = requestQuery.data?.request ?? null;
  const payment = useMemo(() => {
    if (!transactionId) return null;
    const items = paymentQuery.data?.items ?? [];
    return items.find((item) => item.transactionId === transactionId) ?? items[0] ?? null;
  }, [paymentQuery.data, transactionId]);

  const paid = isPaid(request, payment);
  const paymentFailed = payment?.status === "FAILED";
  const paymentPending = payment?.status === "PENDING";
  const hasReference = Boolean(requestId || transactionId);
  const loading = (requestQuery.isPending && Boolean(requestId)) || (paymentQuery.isPending && Boolean(transactionId));
  const queryError = (requestQuery.isError && !requestQuery.data) || (paymentQuery.isError && !paymentQuery.data);

  const refetchAll = async () => {
    await Promise.all([
      requestId ? requestQuery.refetch() : Promise.resolve(),
      transactionId ? paymentQuery.refetch() : Promise.resolve(),
    ]);
  };

  // Poll briefly while the server has not yet confirmed a final state (for
  // example while the gateway IPN is still being processed). Never assume.
  const waitingForFinal = hasReference && !loading && !paid && kind === "success" && !paymentFailed;
  useEffect(() => {
    if (!waitingForFinal || autoChecks >= 8) return;
    const timer = setTimeout(() => {
      ref.current.checks += 1;
      setAutoChecks(ref.current.checks);
      void refetchAll();
    }, 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForFinal, autoChecks]);

  if (loading) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-border bg-white p-8 text-center shadow-[0_10px_40px_rgba(22,59,50,0.08)]" role="status">
        <div className="mx-auto size-12 animate-spin rounded-full border-4 border-limestone border-t-forest" aria-hidden="true" />
        <p className="mt-5 text-sm text-muted-foreground">Checking your payment with the LOOPWISE server…</p>
      </div>
    );
  }

  if (queryError) {
    return (
      <div className="mx-auto max-w-xl">
        <ErrorState
          error={requestQuery.error ?? paymentQuery.error}
          onRetry={() => void refetchAll()}
          title="We could not verify the payment result"
        />
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Your payment status is always available in your payments page — nothing is confirmed from this screen alone.
        </p>
        <div className="mt-4 flex justify-center">
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/dashboard/payments">Open payments</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!hasReference) {
    return (
      <ResultCard
        tone="neutral"
        icon={<HelpCircle className="size-7" aria-hidden="true" />}
        eyebrow="Payment result"
        heading="No payment reference found"
        body="This page needs a request or transaction reference from the payment gateway. Open your payments page to see your latest verified payment status."
        actions={
          <>
            <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
              <Link href="/dashboard/payments">Open payments</Link>
            </Button>
            <Button asChild variant="outline" className="border-border bg-white text-forest">
              <Link href="/dashboard">Back to dashboard</Link>
            </Button>
          </>
        }
      />
    );
  }

  const references = (
    <dl className="mt-5 space-y-2 rounded-xl bg-limestone px-4 py-3 text-left text-xs">
      {transactionId && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Transaction ID</dt>
          <dd className="break-all text-right font-mono text-carbon">{transactionId}</dd>
        </div>
      )}
      {request && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Request</dt>
          <dd className="text-right font-mono font-semibold text-forest">{request.requestNumber}</dd>
        </div>
      )}
      {payment && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="text-right font-medium text-carbon">{formatMoney(payment.amount, payment.currency)}</dd>
        </div>
      )}
      {payment && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Payment record status</dt>
          <dd>
            <StatusBadge kind="payment" status={payment.status} />
          </dd>
        </div>
      )}
      {request && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Request status</dt>
          <dd className="flex flex-wrap justify-end gap-1.5">
            <StatusBadge kind="request" status={request.status} />
            <StatusBadge kind="payment" status={request.paymentStatus} />
          </dd>
        </div>
      )}
    </dl>
  );

  const requestActions = (
    <>
      {request && (
        <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          <Link href={`/dashboard/requests/${request.id}`}>
            View request
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
      <Button asChild variant="outline" className="border-border bg-white text-forest">
        <Link href="/dashboard/payments">Payments</Link>
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={() => void refetchAll()}
        className="text-forest hover:bg-limestone"
      >
        <RefreshCw className="size-4" aria-hidden="true" />
        Check again
      </Button>
    </>
  );

  /* ------------------ Backend says PAID (any result page) ------------------ */
  if (paid) {
    const completed = request?.status === "COMPLETED";
    return (
      <ResultCard
        tone="success"
        icon={<BadgeCheck className="size-7" aria-hidden="true" />}
        eyebrow={COPY[kind].eyebrow}
        heading={completed ? "Payment verified — request completed" : "Payment verified successfully"}
        body={
          <>
            The LOOPWISE server confirmed your payment
            {payment?.paidAt ? ` on ${formatDateTime(payment.paidAt)}` : ""}.{" "}
            {completed
              ? "Recycling records for this request are processed and the request is closed."
              : "Your request is marked paid. The assigned operator can now record recycling for each category."}
            {kind !== "success" && (
              <span className="mt-2 block font-medium text-carbon">
                The gateway returned a “{kind}” result, but the verified server record shows this payment as paid, so
                the paid status is authoritative.
              </span>
            )}
          </>
        }
        extra={references}
        actions={requestActions}
      />
    );
  }

  /* ------------------------------ Success page ----------------------------- */
  if (kind === "success") {
    return (
      <ResultCard
        tone="warning"
        icon={<Clock className="size-7" aria-hidden="true" />}
        eyebrow={COPY.success.eyebrow}
        heading={COPY.success.pendingTitle}
        body={
          <>
            The gateway returned you to LOOPWISE, but the server has not yet recorded this payment as verified.
            <strong className="font-semibold text-carbon"> This is not a confirmed payment yet.</strong> Verification
            usually finishes within a few seconds. We are checking automatically
            {autoChecks >= 8 ? " — automatic checks have paused." : ", or you can check again now."}
          </>
        }
        extra={references}
        actions={
          requestActions
        }
        footer={
          <p className="text-xs leading-relaxed text-muted-foreground">
            Never rely on the browser redirect alone. A payment is only accepted once the server verifies it directly
            with the payment gateway. If you were charged and this stays pending, open your payments page or contact
            support with your transaction ID.
          </p>
        }
      />
    );
  }

  /* ------------------------------ Failed page ------------------------------ */
  if (kind === "failed") {
    if (paymentFailed || (!paymentPending && request && request.paymentStatus !== "PAID")) {
      return (
        <ResultCard
          tone="danger"
          icon={<CircleX className="size-7" aria-hidden="true" />}
          eyebrow={COPY.failed.eyebrow}
          heading="Payment failed — no payment was recorded"
          body={
            <>
              The payment gateway did not complete this transaction
              {reason ? ` (${reason}).` : "."} Your pickup
              request has not been marked paid. You can start a new secure payment from your request.
            </>
          }
          extra={references}
          actions={
            <>
              {requestId ? (
                <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                  <Link href={`/dashboard/requests/${requestId}`}>
                    <CreditCard className="size-4" aria-hidden="true" />
                    Try payment again
                  </Link>
                </Button>
              ) : null}
              <Button asChild variant="outline" className="border-border bg-white text-forest">
                <Link href="/dashboard/payments">Payments</Link>
              </Button>
            </>
          }
        />
      );
    }
    return (
      <ResultCard
        tone="warning"
        icon={<Clock className="size-7" aria-hidden="true" />}
        eyebrow={COPY.failed.eyebrow}
        heading={COPY.failed.pendingTitle}
        body={
          <>
            The gateway returned a failure result, but the server does not show a failed payment record yet. Check
            again in a moment — your request will only be marked paid after server verification.
          </>
        }
        extra={references}
        actions={requestActions}
      />
    );
  }

  /* ----------------------------- Cancelled page ---------------------------- */
  return (
    <ResultCard
      tone="neutral"
      icon={<ShieldAlert className="size-7" aria-hidden="true" />}
      eyebrow={COPY.cancelled.eyebrow}
      heading="Payment cancelled — nothing was charged"
      body={
        <>
          You left the secure payment page before completing the payment
          {reason ? ` (${reason})` : ""}. No verified payment was recorded and your request is still awaiting payment.
          You can restart payment whenever you are ready.
        </>
      }
      extra={references}
      actions={
        <>
          {requestId ? (
            <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
              <Link href={`/dashboard/requests/${requestId}`}>
                <CreditCard className="size-4" aria-hidden="true" />
                Return to request
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/dashboard/payments">Payments</Link>
          </Button>
        </>
      }
    />
  );
}

function ResultCard({
  tone,
  icon,
  eyebrow,
  heading,
  body,
  extra,
  actions,
  footer,
}: {
  tone: "success" | "warning" | "danger" | "neutral";
  icon: React.ReactNode;
  eyebrow: string;
  heading: string;
  body: React.ReactNode;
  extra?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const iconClasses = {
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-error-soft text-error",
    neutral: "bg-[#ecebe3] text-forest",
  }[tone];
  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-3xl border border-border bg-white p-7 text-center shadow-[0_10px_40px_rgba(22,59,50,0.08)] sm:p-9">
        <div className={`mx-auto flex size-16 items-center justify-center rounded-2xl ${iconClasses}`}>{icon}</div>
        <p className="eyebrow mt-5 text-forest/70">{eyebrow}</p>
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-forest sm:text-3xl">{heading}</h1>
        <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</div>
        {extra}
        {actions && <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>}
        {footer && <div className="mt-5 border-t border-border pt-4">{footer}</div>}
      </div>
    </div>
  );
}

export function PaymentResultPage({ kind }: { kind: ResultKind }) {
  return (
    <div className="min-h-[80vh] bg-limestone px-4 py-12 sm:py-16">
      <PaymentResultView kind={kind} />
    </div>
  );
}
