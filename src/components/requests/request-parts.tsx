import { CalendarClock, Check, CreditCard, MapPin, Recycle, Scale, Truck, X } from "lucide-react";
import { RemoteImage } from "@/components/shared/remote-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDateOnly, formatDateTime, formatMoney, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  TIME_SLOT_LABELS,
  type RecyclingRecord,
  type RequestBase,
  type RequestItem,
  type RequestPickup,
  type TimelineEntry,
} from "@/types/api";

export function RequestItemsList({
  items,
  showActual = false,
}: {
  items: RequestItem[];
  showActual?: boolean;
}) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-white">
      {items.map((item, index) => (
        <li key={`${item.categoryId}-${index}`} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
          {item.wasteImageUrl ? (
            <div className="h-20 w-full shrink-0 overflow-hidden rounded-lg border border-border sm:w-24">
              <RemoteImage
                src={item.wasteImageUrl}
                alt={`Waste photo for ${item.categoryNameSnapshot}`}
                className="h-full w-full"
              />
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-sm font-semibold text-forest">{item.categoryNameSnapshot}</h3>
              <span className="rounded-full bg-limestone px-2 py-0.5 font-mono text-[11px] text-forest">
                {formatMoney(item.savedUnitPrice)}/kg
              </span>
            </div>
            {item.description && <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>}
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-xs">
              <div>
                <dt className="inline text-muted-foreground">Estimated: </dt>
                <dd className="inline font-medium text-carbon">{formatWeight(item.estimatedWeight)}</dd>
              </div>
              <div>
                <dt className="inline text-muted-foreground">Estimated line fee: </dt>
                <dd className="inline font-medium text-carbon">{formatMoney(item.estimatedLineFee)}</dd>
              </div>
              {showActual && (
                <>
                  <div>
                    <dt className="inline text-muted-foreground">Actual collected: </dt>
                    <dd className="inline font-medium text-carbon">
                      {item.actualWeight === null ? "Not recorded yet" : formatWeight(item.actualWeight)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-muted-foreground">Actual line fee: </dt>
                    <dd className="inline font-medium text-carbon">
                      {item.actualLineFee === null ? "—" : formatMoney(item.actualLineFee)}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PickupDetails({ pickup }: { pickup: RequestPickup }) {
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      <div className="sm:col-span-2">
        <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" /> Pickup address
        </dt>
        <dd className="mt-1 text-carbon">
          {pickup.address}, {pickup.city}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Preferred date & slot</dt>
        <dd className="mt-1 text-carbon">
          {formatDateOnly(pickup.preferredDate)} · {TIME_SLOT_LABELS[pickup.preferredTimeSlot]}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Confirmed schedule</dt>
        <dd className="mt-1 text-carbon">
          {pickup.confirmedDate && pickup.confirmedTimeSlot ? (
            <>
              {formatDateOnly(pickup.confirmedDate)} · {TIME_SLOT_LABELS[pickup.confirmedTimeSlot]}
            </>
          ) : (
            <span className="text-muted-foreground">Not confirmed by operator yet</span>
          )}
        </dd>
      </div>
      {pickup.instructions && (
        <div className="sm:col-span-2">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Instructions</dt>
          <dd className="mt-1 text-carbon">{pickup.instructions}</dd>
        </div>
      )}
    </dl>
  );
}

export function RequestTimeline({ timeline }: { timeline: TimelineEntry[] }) {
  if (timeline.length === 0) {
    return <p className="text-sm text-muted-foreground">No timeline entries have been recorded yet.</p>;
  }
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {timeline.map((entry, index) => {
        const negative = entry.status === "REJECTED" || entry.status === "CANCELLED";
        return (
          <li key={`${entry.status}-${entry.at}-${index}`} className="relative">
            <span
              className={cn(
                "absolute -left-[1.9rem] top-0.5 flex size-4 items-center justify-center rounded-full ring-4 ring-white",
                negative ? "bg-error text-white" : "bg-forest text-lime",
              )}
              aria-hidden="true"
            >
              {negative ? <X className="size-2.5" /> : <Check className="size-2.5" />}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge kind="request" status={entry.status} />
              <time dateTime={entry.at} className="text-xs text-muted-foreground">
                {formatDateTime(entry.at)}
              </time>
              {entry.actorRole && (
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  by {entry.actorRole}
                </span>
              )}
            </div>
            {entry.note && <p className="mt-1.5 text-sm leading-relaxed text-carbon">{entry.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function FeeSummary({ request }: { request: RequestBase }) {
  return (
    <dl className="space-y-2.5 text-sm">
      <div className="flex items-center justify-between gap-4">
        <dt className="text-muted-foreground">Estimated fee</dt>
        <dd className="font-medium text-carbon">{formatMoney(request.estimatedFee)}</dd>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-border pt-2.5">
        <dt className="text-muted-foreground">Final fee (after weighing)</dt>
        <dd className="font-heading text-lg font-bold text-forest">
          {request.finalFee === null ? "Pending collection" : formatMoney(request.finalFee)}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-4">
        <dt className="text-muted-foreground">Payment status</dt>
        <dd>
          <StatusBadge kind="payment" status={request.paymentStatus} />
        </dd>
      </div>
      <p className="rounded-lg bg-limestone px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Fees are calculated by the LOOPWISE server from recorded actual weights and the category price saved when the
        request was submitted.
      </p>
    </dl>
  );
}

export function RecyclingTracker({
  records,
  summary,
}: {
  records: RecyclingRecord[];
  summary: {
    totalCategories: number;
    recordedCategories: number;
    processedCategories: number;
    allProcessed: boolean;
    totalRecyclableWeight: number;
    totalNonRecyclableWeight: number;
  };
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-limestone/60 p-3">
          <p className="text-xs text-muted-foreground">Categories</p>
          <p className="mt-1 font-heading text-lg font-bold text-forest">
            {summary.recordedCategories}/{summary.totalCategories} recorded
          </p>
        </div>
        <div className="rounded-xl border border-border bg-limestone/60 p-3">
          <p className="text-xs text-muted-foreground">Processed</p>
          <p className="mt-1 font-heading text-lg font-bold text-forest">{summary.processedCategories} processed</p>
        </div>
        <div className="rounded-xl border border-border bg-limestone/60 p-3">
          <p className="text-xs text-muted-foreground">Recyclable</p>
          <p className="mt-1 font-heading text-lg font-bold text-forest">{formatWeight(summary.totalRecyclableWeight)}</p>
        </div>
        <div className="rounded-xl border border-border bg-limestone/60 p-3">
          <p className="text-xs text-muted-foreground">Non-recyclable</p>
          <p className="mt-1 font-heading text-lg font-bold text-forest">
            {formatWeight(summary.totalNonRecyclableWeight)}
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
          <Recycle className="size-4 text-forest" aria-hidden="true" />
          Recycling records will appear here after payment is verified and the operator starts processing.
        </p>
      ) : (
        <ul className="space-y-3">
          {records.map((record) => (
            <li key={record.id} className="rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-semibold text-forest">
                  {record.categoryName ?? "Category"}
                </h3>
                <StatusBadge kind="recycling" status={record.processingStatus} />
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Collected weight</dt>
                  <dd className="mt-0.5 font-medium text-carbon">{formatWeight(record.actualWeight)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Recyclable</dt>
                  <dd className="mt-0.5 font-medium text-carbon">{formatWeight(record.recyclableWeight)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Non-recyclable</dt>
                  <dd className="mt-0.5 font-medium text-carbon">{formatWeight(record.nonRecyclableWeight)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Recycling center</dt>
                  <dd className="mt-0.5 font-medium text-carbon">
                    {record.recyclingCenter
                      ? `${record.recyclingCenter.name}, ${record.recyclingCenter.location}`
                      : "Not specified"}
                  </dd>
                </div>
              </dl>
              {record.processingNotes && (
                <p className="mt-3 rounded-lg bg-limestone px-3 py-2 text-xs text-muted-foreground">
                  {record.processingNotes}
                </p>
              )}
              {record.processedAt && (
                <p className="mt-2 text-xs text-muted-foreground">Processed {formatDateTime(record.processedAt)}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const STATUS_HINTS: Record<string, string> = {
  REQUESTED: "Waiting for administrator review.",
  APPROVED: "Approved and assigned to a field operator.",
  REJECTED: "This request was declined. See the reason below.",
  SCHEDULED: "The operator confirmed your pickup schedule.",
  COLLECTED: "Waste has been collected and weighed.",
  AWAITING_PAYMENT: "Your final fee is ready. Complete payment to allow recycling records.",
  PAID: "Payment verified. Recycling records are being prepared.",
  COMPLETED: "Recycling is recorded and processed. Request closed.",
  CANCELLED: "This request was cancelled before collection.",
};

export function RequestStatusBanner({ request }: { request: RequestBase }) {
  const icon =
    request.status === "SCHEDULED" ? (
      <CalendarClock className="size-5" aria-hidden="true" />
    ) : request.status === "AWAITING_PAYMENT" ? (
      <CreditCard className="size-5" aria-hidden="true" />
    ) : request.status === "COLLECTED" ? (
      <Scale className="size-5" aria-hidden="true" />
    ) : (
      <Truck className="size-5" aria-hidden="true" />
    );
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest text-lime">
          {icon}
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="request" status={request.status} />
            <StatusBadge kind="payment" status={request.paymentStatus} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">{STATUS_HINTS[request.status]}</p>
        </div>
      </div>
      {request.rejectionReason && (
        <p className="w-full rounded-lg border border-error/20 bg-error-soft px-3 py-2 text-sm text-error">
          Reason: {request.rejectionReason}
        </p>
      )}
    </div>
  );
}
