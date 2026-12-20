"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  Recycle,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { CollectionForm } from "@/components/operator/collection-form";
import { RecyclingForm } from "@/components/operator/recycling-form";
import { ScheduleForm } from "@/components/operator/schedule-form";
import {
  FeeSummary,
  PickupDetails,
  RecyclingTracker,
  RequestItemsList,
  RequestStatusBanner,
  RequestTimeline,
} from "@/components/requests/request-parts";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader, SectionCard } from "@/components/shared/page-header";
import { ErrorState, InlineNotice, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import {
  completeOperatorRequest,
  getOperatorRequest,
  listRecyclingCenters,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateOnly, formatDateTime } from "@/lib/format";

export default function OperatorRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const queryClient = useQueryClient();
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  const query = useQuery({
    queryKey: ["operator", "request", id],
    queryFn: () => getOperatorRequest(id),
    enabled: Boolean(id),
  });

  const centersQuery = useQuery({
    queryKey: ["recycling-centers"],
    queryFn: listRecyclingCenters,
    enabled: Boolean(id) && query.data?.request.status === "PAID",
  });

  const refreshAll = async () => {
    await Promise.all([
      query.refetch(),
      queryClient.invalidateQueries({ queryKey: ["operator", "requests"] }),
      queryClient.invalidateQueries({ queryKey: ["operator", "recycling"] }),
      queryClient.invalidateQueries({ queryKey: ["operator", "dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["operator", "analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await completeOperatorRequest(id);
      toast.success("Request completed — customer notified");
      setCompleteOpen(false);
      await refreshAll();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not complete the request."));
    } finally {
      setCompleting(false);
    }
  };

  if (query.isPending) return <LoadingBlock rows={6} />;
  if (query.isError) {
    return (
      <>
        <PageHeader title="Assigned request" />
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="This request could not be loaded"
        />
        <p className="mt-3 text-xs text-muted-foreground">
          Only requests assigned to you are accessible. If an administrator reassigned this request, it no longer
          appears in your workspace.
        </p>
      </>
    );
  }

  const request = query.data.request;
  const customer = request.customer ?? null;
  const summary = request.recycling.summary;
  const actualsVisible = ["COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"].includes(request.status);

  return (
    <>
      <PageHeader
        eyebrow="Assigned pickup"
        title={request.requestNumber}
        description={`Requested ${formatDateTime(request.createdAt)} · Last updated ${formatDateTime(request.updatedAt)}`}
        actions={
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/operator/requests">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All assigned requests
            </Link>
          </Button>
        }
      />

      <div className="space-y-5">
        <RequestStatusBanner request={request} />

        {request.status === "APPROVED" && (
          <SectionCard title="Confirm pickup schedule" description="You have been assigned this request. Confirm when you will collect it.">
            <ScheduleForm requestId={request.id} onDone={refreshAll} />
          </SectionCard>
        )}

        {request.status === "SCHEDULED" && (
          <SectionCard
            title="Record collection & actual weights"
            description={`Scheduled for ${formatDateOnly(request.pickup.confirmedDate)} · ${request.pickup.confirmedTimeSlot ?? ""}`}
          >
            <CollectionForm request={request} onDone={refreshAll} />
          </SectionCard>
        )}

        {request.status === "AWAITING_PAYMENT" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#efd9a8] bg-warning-soft p-4">
            <div className="flex items-start gap-3 text-sm text-warning">
              <Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Waiting for the customer to pay</p>
                <p className="mt-0.5 text-carbon/80">
                  The final fee has been calculated and the customer has been notified. You can record recycling once
                  the server verifies payment (status{" "}
                  <span className="font-mono text-xs">PAID</span>).
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void query.refetch()}
              className="border-[#efd9a8] bg-white text-carbon hover:bg-warning-soft"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh status
            </Button>
          </div>
        )}

        {request.status === "COMPLETED" && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#bfe0cd] bg-success-soft p-4 text-sm text-success">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">This request is completed</p>
              <p className="mt-0.5 text-carbon/80">
                All recycling records are processed and the request is closed. Records can no longer be changed.
              </p>
            </div>
          </div>
        )}

        {(request.status === "REJECTED" || request.status === "CANCELLED") && (
          <InlineNotice tone="warning" title={`Request ${request.status.toLowerCase()}`}>
            {request.rejectionReason
              ? `Reason recorded: ${request.rejectionReason}`
              : "No further collection or recycling action is needed for this request."}
          </InlineNotice>
        )}

        {request.status === "PAID" && (
          <SectionCard
            title="Record recycling outcomes"
            description="Payment is verified. Record recyclable and non-recyclable weights for each category, then mark them processed."
          >
            {centersQuery.isError && (
              <div className="mb-4">
                <InlineNotice tone="warning">
                  Recycling centers could not be loaded. You can still record weights and leave the center
                  unspecified.{" "}
                  <button
                    type="button"
                    onClick={() => void centersQuery.refetch()}
                    className="font-medium underline underline-offset-2"
                  >
                    Try again
                  </button>
                </InlineNotice>
              </div>
            )}
            <RecyclingForm
              request={request}
              centers={centersQuery.data?.items ?? []}
              onDone={refreshAll}
            />

            <div className="mt-6 rounded-xl border border-border bg-limestone/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-forest">
                    <BadgeCheck className="size-4" aria-hidden="true" />
                    Complete request
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {summary.allProcessed
                      ? "Every category is recorded and processed. Completing the request closes it and notifies the customer."
                      : `All categories must be processed before completing (${summary.processedCategories}/${summary.totalCategories} processed).`}
                  </p>
                </div>
                <Button
                  type="button"
                  disabled={!summary.allProcessed}
                  onClick={() => setCompleteOpen(true)}
                  className="bg-forest text-limestone hover:bg-[#1e4a3f]"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Complete request
                </Button>
              </div>
            </div>
          </SectionCard>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="space-y-6">
            <SectionCard
              title="Waste items"
              description={`${request.items.length} ${request.items.length === 1 ? "category" : "categories"} requested`}
            >
              <RequestItemsList items={request.items} showActual={actualsVisible} />
            </SectionCard>

            {(request.collectionDate || request.collectionNotes || request.collectionProofUrl) && (
              <SectionCard title="Collection record" description="What was recorded at pickup.">
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  {request.collectionDate && (
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Collection date</dt>
                      <dd className="mt-1 text-carbon">{formatDateOnly(request.collectionDate)}</dd>
                    </div>
                  )}
                  {request.collectionNotes && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</dt>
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
            )}

            <SectionCard title="Recycling tracking" description="Recorded and processed recycling for each category.">
              <RecyclingTracker records={request.recycling.records} summary={summary} />
            </SectionCard>

            <SectionCard title="Timeline" description="Every status change on this request, newest last.">
              <RequestTimeline timeline={request.timeline} />
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard title="Customer">
              {customer ? (
                <div className="space-y-3 text-sm">
                  <p className="flex items-center gap-2.5 font-medium text-carbon">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-limestone text-forest" aria-hidden="true">
                      <UserRound className="size-4" />
                    </span>
                    {customer.name}
                  </p>
                  {customer.phone && (
                    <a
                      href={`tel:${customer.phone}`}
                      className="flex items-center gap-2 rounded-lg text-forest underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Phone className="size-3.5" aria-hidden="true" />
                      {customer.phone}
                    </a>
                  )}
                  {customer.email && (
                    <p className="break-all text-xs text-muted-foreground">{customer.email}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Customer details are not included for this request.</p>
              )}
            </SectionCard>

            <SectionCard title="Pickup details">
              <PickupDetails pickup={request.pickup} />
            </SectionCard>

            <SectionCard title="Fee & payment">
              <FeeSummary request={request} />
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Latest update</span>
                <span>{formatDateTime(request.updatedAt)}</span>
              </div>
            </SectionCard>

            <div className="rounded-2xl border border-border bg-white p-5 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Only pick up the categories listed on the request. Weigh each category separately — the recorded actual
                weights determine the customer&apos;s final fee.
              </p>
              <p className="mt-2 flex items-start gap-2">
                <Recycle className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Recycling totals reconcile per category: recyclable + non-recyclable must equal the collected weight.
                Processed records are final.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title="Complete this request?"
        description={`Request ${request.requestNumber} will be marked COMPLETED, recycling records will be locked, and the customer will be notified. This cannot be undone.`}
        confirmLabel={completing ? "Completing…" : "Complete request"}
        cancelLabel="Not yet"
        pending={completing}
        onConfirm={() => void handleComplete()}
      />
    </>
  );
}
