"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, Loader2, MapPin, ReceiptText, RefreshCw, Recycle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader, SectionCard } from "@/components/shared/page-header";
import { ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FeeSummary,
  PickupDetails,
  RecyclingTracker,
  RequestItemsList,
  RequestStatusBanner,
  RequestTimeline,
} from "@/components/requests/request-parts";
import { cancelCustomerRequest, createPaymentSession, getCustomerRequest } from "@/lib/api";
import { ApiError, getErrorMessage } from "@/lib/api/http";
import { formatDateOnly, formatDateTime } from "@/lib/format";
import { CUSTOMER_CANCELLABLE_STATUSES } from "@/types/api";

export default function CustomerRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const query = useQuery({
    queryKey: ["customer", "request", id],
    queryFn: () => getCustomerRequest(id),
    enabled: Boolean(id),
  });

  const refreshAll = async () => {
    await Promise.all([
      query.refetch(),
      queryClient.invalidateQueries({ queryKey: ["customer", "requests"] }),
      queryClient.invalidateQueries({ queryKey: ["customer", "dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const handlePay = async () => {
    if (!id) return;
    setPaying(true);
    try {
      const key =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const session = await createPaymentSession(id, key);
      if (session.gatewayPageUrl) {
        window.location.assign(session.gatewayPageUrl);
        return;
      }
      toast.info("Payment session is being prepared. Please try again in a moment.");
      await refreshAll();
    } catch (error) {
      if (error instanceof ApiError && error.code === "PAYMENT_PENDING") {
        const existingUrl = error.errors.find(
          (item) => typeof item.gatewayPageUrl === "string" && item.gatewayPageUrl.length > 0,
        )?.gatewayPageUrl as string | undefined;
        if (existingUrl) {
          window.location.assign(existingUrl);
          return;
        }
        toast.info("A payment session is already in progress for this request. Check your payments page.");
        await refreshAll();
      } else {
        toast.error(getErrorMessage(error, "Could not start the payment session."));
      }
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const reason = cancelReason.trim();
      await cancelCustomerRequest(id, reason || undefined);
      toast.success("Request cancelled");
      setCancelOpen(false);
      setCancelReason("");
      await refreshAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not cancel the request."));
    } finally {
      setCancelling(false);
    }
  };

  if (query.isPending) return <LoadingBlock rows={6} />;
  if (query.isError) {
    return (
      <>
        <PageHeader title="Request details" />
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Request could not be loaded" />
      </>
    );
  }

  const request = query.data.request;
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(request.status);
  const canPay = request.status === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID";

  return (
    <>
      <PageHeader
        eyebrow="Pickup request"
        title={request.requestNumber}
        description={`Submitted ${formatDateTime(request.createdAt)}${request.assignedOperator ? ` · Operator: ${request.assignedOperator.name}` : ""}`}
        actions={
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/dashboard/requests">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All requests
            </Link>
          </Button>
        }
      />

      <div className="space-y-5">
        <RequestStatusBanner request={request} />

        {request.status === "CANCELLED" && (
          <div className="rounded-2xl border border-border bg-[#ecebe3] p-4 text-sm text-carbon">
            This request was cancelled. No fee is due.
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="space-y-6">
            <SectionCard
              title="Waste items"
              description={`${request.items.length} ${request.items.length === 1 ? "category" : "categories"} in this request`}
            >
              <RequestItemsList items={request.items} showActual={request.status !== "REQUESTED" && request.status !== "APPROVED" && request.status !== "REJECTED"} />
            </SectionCard>

            {request.collectionDate || request.collectionNotes || request.collectionProofUrl ? (
              <SectionCard
                title="Collection record"
                description="Recorded by the assigned operator when your waste was collected and weighed."
              >
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  {request.collectionDate && (
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Collection date</dt>
                      <dd className="mt-1 text-carbon">{formatDateOnly(request.collectionDate)}</dd>
                    </div>
                  )}
                  {request.collectionNotes && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Operator notes</dt>
                      <dd className="mt-1 text-carbon">{request.collectionNotes}</dd>
                    </div>
                  )}
                </dl>
                {request.collectionProofUrl && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Collection proof
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={request.collectionProofUrl}
                      alt={`Collection proof photo for request ${request.requestNumber}`}
                      loading="lazy"
                      className="max-h-72 w-full rounded-xl border border-border object-cover"
                    />
                  </div>
                )}
              </SectionCard>
            ) : null}

            <SectionCard
              title="Recycling tracking"
              description="Recorded by your operator after payment is verified. Only processed records count toward recycled totals."
            >
              <RecyclingTracker records={request.recycling.records} summary={request.recycling.summary} />
            </SectionCard>

            <SectionCard title="Timeline" description="Every status change on this request, newest last.">
              <RequestTimeline timeline={request.timeline} />
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard title="Fee & payment">
              <FeeSummary request={request} />
              <div className="mt-4 space-y-2">
                {canPay && (
                  <Button
                    type="button"
                    onClick={() => void handlePay()}
                    disabled={paying}
                    className="h-11 w-full bg-lime text-base font-semibold text-forest hover:bg-[#d6ec8a]"
                  >
                    {paying ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CreditCard className="size-4" aria-hidden="true" />
                    )}
                    {paying ? "Starting secure payment…" : "Pay securely"}
                  </Button>
                )}
                {request.paymentStatus === "PENDING" && request.status === "AWAITING_PAYMENT" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handlePay()}
                    disabled={paying}
                    className="w-full border-border bg-white text-forest"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Resume pending payment
                  </Button>
                )}
                <Button asChild variant="outline" className="w-full border-border bg-white text-forest">
                  <Link href="/dashboard/payments">
                    <ReceiptText className="size-4" aria-hidden="true" />
                    View payment history
                  </Link>
                </Button>
                {canCancel && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setCancelOpen(true)}
                    className="w-full text-error hover:bg-error-soft hover:text-error"
                  >
                    <XCircle className="size-4" aria-hidden="true" />
                    Cancel request
                  </Button>
                )}
              </div>
            </SectionCard>

            <SectionCard title="Pickup details">
              <PickupDetails pickup={request.pickup} />
              {request.assignedOperator && (
                <div className="mt-4 rounded-xl bg-limestone/70 p-3.5 text-sm">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Assigned operator</p>
                  <p className="mt-1 font-medium text-carbon">{request.assignedOperator.name}</p>
                  {request.assignedOperator.phone && (
                    <p className="text-muted-foreground">{request.assignedOperator.phone}</p>
                  )}
                </div>
              )}
            </SectionCard>

            <div className="rounded-2xl border border-border bg-white p-5 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <Recycle className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Recycling records become available once payment is verified. Payment confirmation is never taken from
                the browser redirect alone — the server verifies it with the gateway.
              </p>
              <p className="mt-2 flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Need to change your pickup details? Cancel before collection and submit a new request, or wait for
                your operator to contact you.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) setCancelReason("");
        }}
        title="Cancel this pickup request?"
        description={
          <span className="block space-y-3">
            <span className="block">
              Request {request.requestNumber} will be cancelled before collection and no fee will be due. This cannot
              be undone.
            </span>
            <span className="block text-left">
              <Label htmlFor="cancel-reason" className="mb-1.5 block text-carbon">
                Reason (optional)
              </Label>
              <Textarea
                id="cancel-reason"
                rows={2}
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                placeholder="Tell us why you are cancelling"
                className="border-input bg-white"
              />
            </span>
          </span>
        }
        confirmLabel={cancelling ? "Cancelling…" : "Cancel request"}
        cancelLabel="Keep request"
        destructive
        pending={cancelling}
        onConfirm={() => void handleCancel()}
      />
    </>
  );
}
