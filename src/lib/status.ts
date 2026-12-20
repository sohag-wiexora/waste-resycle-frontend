export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "brand";

const REQUEST_STATUS_META: Record<string, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Requested", tone: "info" },
  APPROVED: { label: "Approved", tone: "brand" },
  REJECTED: { label: "Rejected", tone: "danger" },
  SCHEDULED: { label: "Scheduled", tone: "info" },
  COLLECTED: { label: "Collected", tone: "success" },
  AWAITING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
};

const PAYMENT_STATUS_META: Record<string, { label: string; tone: Tone }> = {
  UNPAID: { label: "Unpaid", tone: "neutral" },
  PENDING: { label: "Pending", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
};

const ACTIVE_STATUS_META: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "success" },
  INACTIVE: { label: "Inactive", tone: "neutral" },
};

const RECYCLING_STATUS_META: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "warning" },
  PROCESSED: { label: "Processed", tone: "success" },
};

export type StatusKind = "request" | "payment" | "active" | "recycling";

export function getStatusMeta(kind: StatusKind, status: string): { label: string; tone: Tone } {
  const table =
    kind === "request"
      ? REQUEST_STATUS_META
      : kind === "payment"
        ? PAYMENT_STATUS_META
        : kind === "active"
          ? ACTIVE_STATUS_META
          : RECYCLING_STATUS_META;
  return table[status] ?? { label: status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()), tone: "neutral" };
}

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  REQUEST_CREATED: "Request created",
  REQUEST_APPROVED: "Request approved",
  REQUEST_REJECTED: "Request rejected",
  REQUEST_CANCELLED: "Request cancelled",
  REQUEST_REASSIGNED: "Request reassigned",
  PICKUP_SCHEDULED: "Pickup scheduled",
  WASTE_COLLECTED: "Waste collected",
  PAYMENT_COMPLETED: "Payment completed",
  RECYCLING_COMPLETED: "Recycling completed",
};

export const TONE_CLASSES: Record<Tone, string> = {
  neutral: "border-[#d8dbd3] bg-[#e9e8df] text-[#202A26]",
  info: "border-[#c5dced] bg-info-soft text-info",
  success: "border-[#bfe0cd] bg-success-soft text-success",
  warning: "border-[#efd9a8] bg-warning-soft text-warning",
  danger: "border-[#f0c4c0] bg-error-soft text-error",
  brand: "border-forest/20 bg-forest text-limestone",
};
