"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Recycle,
  Trash2,
  UserCog,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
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
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  approveAdminRequest,
  cancelAdminRequest,
  deleteAdminRequest,
  getAdminRequest,
  listAdminOperators,
  reassignAdminRequest,
  rejectAdminRequest,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateOnly, formatDateTime, formatMoney } from "@/lib/format";

const REJECTABLE = ["REQUESTED", "APPROVED"];
const ASSIGNABLE = ["APPROVED", "SCHEDULED"];
const CANCELLABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];

type ActionKind = "approve" | "reject" | "reassign" | "cancel" | null;

function OperatorSelect({
  id,
  operators,
  value,
  onChange,
  loading,
}: {
  id: string;
  operators: Array<{ id: string; name: string; email: string; phone: string | null }>;
  value: string;
  onChange: (value: string) => void;
  loading: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Assign to active operator</Label>
      <Select value={value} onValueChange={onChange} disabled={loading || operators.length === 0}>
        <SelectTrigger id={id} className="h-10 w-full border-input bg-white">
          <SelectValue placeholder={loading ? "Loading operators…" : "Select an operator"} />
        </SelectTrigger>
        <SelectContent className="bg-white">
          {operators.map((operator) => (
            <SelectItem key={operator.id} value={operator.id}>
              {operator.name} · {operator.email}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!loading && operators.length === 0 && (
        <p className="text-sm text-warning">
          No active operator accounts are available. Create or reactivate an operator before approving or reassigning
          requests.
        </p>
      )}
    </div>
  );
}

export default function AdminRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();

  const [action, setAction] = useState<ActionKind>(null);
  const [operatorId, setOperatorId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const query = useQuery({
    queryKey: ["admin", "request", id],
    queryFn: () => getAdminRequest(id),
    enabled: Boolean(id),
  });

  const operatorsQuery = useQuery({
    queryKey: ["admin", "operators", "active-options"],
    queryFn: () => listAdminOperators({ page: 1, limit: 100, isActive: true }),
    enabled: Boolean(id),
  });
  const operators = operatorsQuery.data?.items ?? [];

  const refreshAll = async () => {
    await Promise.all([
      query.refetch(),
      queryClient.invalidateQueries({ queryKey: ["admin", "requests"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const openAction = (kind: ActionKind) => {
    setActionError(null);
    setOperatorId("");
    setRejectReason("");
    setCancelReason("");
    setAction(kind);
  };

  const closeAction = () => {
    if (pending) return;
    setAction(null);
    setActionError(null);
  };

  const runAction = async () => {
    if (!action) return;
    setActionError(null);
    if (action === "approve" || action === "reassign") {
      if (!operatorId) {
        setActionError("Select an active operator first.");
        return;
      }
    }
    if (action === "reject") {
      const trimmed = rejectReason.trim();
      if (trimmed.length < 3 || trimmed.length > 500) {
        setActionError("Provide a rejection reason between 3 and 500 characters.");
        return;
      }
    }
    if (action === "cancel") {
      const trimmed = cancelReason.trim();
      if (trimmed.length > 0 && (trimmed.length < 3 || trimmed.length > 500)) {
        setActionError("Cancellation reason must be 3–500 characters, or leave it blank.");
        return;
      }
    }

    setPending(true);
    try {
      if (action === "approve") {
        await approveAdminRequest(id, operatorId);
        toast.success("Request approved and operator assigned");
      } else if (action === "reassign") {
        await reassignAdminRequest(id, operatorId);
        toast.success("Operator reassigned");
      } else if (action === "reject") {
        await rejectAdminRequest(id, rejectReason.trim());
        toast.success("Request rejected — customer notified");
      } else if (action === "cancel") {
        await cancelAdminRequest(id, cancelReason.trim() || undefined);
        toast.success("Request cancelled");
      }
      setAction(null);
      await refreshAll();
    } catch (error) {
      const message = getErrorMessage(error, "The action could not be completed.");
      setActionError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  };

  if (query.isPending) return <LoadingBlock rows={7} />;
  if (query.isError) {
    return (
      <>
        <PageHeader title="Request management" />
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="This request could not be loaded"
        />
        <p className="mt-3">
          <Link
            href="/admin/requests"
            className="text-sm font-medium text-forest underline underline-offset-4 hover:text-[#1e4a3f]"
          >
            Back to all requests
          </Link>
        </p>
      </>
    );
  }

  const request = query.data.request;
  const customer = request.customer ?? null;
  const operator = request.assignedOperator ?? null;
  const summary = request.recycling.summary;
  const payments = request.payments ?? [];
  const actualsVisible = ["COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"].includes(request.status);

  const canApprove = request.status === "REQUESTED";
  const canReject = REJECTABLE.includes(request.status);
  const canReassign = ASSIGNABLE.includes(request.status);
  const canCancel = CANCELLABLE.includes(request.status);
  const canDelete =
    !request.collectionDate &&
    request.status !== "AWAITING_PAYMENT" &&
    request.status !== "PAID" &&
    request.status !== "COMPLETED" &&
    payments.length === 0 &&
    request.recycling.records.length === 0 &&
    !request.items.some((item) => item.actualWeight !== null && item.actualWeight !== undefined);
  const hasAdminActions = canReject || canReassign || canCancel || canDelete;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteAdminRequest(id);
      toast.success(`Request ${request.requestNumber} deleted`);
      setDeleteOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "requests"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] }),
      ]);
      router.push("/admin/requests");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the request."));
      setDeleting(false);
    }
  };

  const actionTitle =
    action === "approve"
      ? "Approve & assign request"
      : action === "reassign"
        ? "Reassign operator"
        : action === "reject"
          ? "Reject request"
          : action === "cancel"
            ? "Cancel request"
            : "";
  const actionDescription =
    action === "approve"
      ? `Approving ${request.requestNumber} moves it to APPROVED and notifies the chosen operator and the customer.`
      : action === "reassign"
        ? "The previous operator loses access to this request and both operators are notified."
        : action === "reject"
          ? "The request is closed as REJECTED and the customer sees the reason you enter."
          : action === "cancel"
            ? "Only requests before collection (REQUESTED, APPROVED or SCHEDULED) can be cancelled by an administrator."
            : "";

  return (
    <>
      <PageHeader
        eyebrow="Request management"
        title={request.requestNumber}
        description={`Created ${formatDateTime(request.createdAt)} · Last updated ${formatDateTime(request.updatedAt)}`}
        actions={
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/admin/requests">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All requests
            </Link>
          </Button>
        }
      />

      <div className="space-y-5">
        <RequestStatusBanner request={request} />

        {(canApprove || hasAdminActions) && (
          <SectionCard
            title={canApprove ? "Administrator actions" : "Manage this request"}
            description="Actions follow the request state machine. If the request has moved on since this page loaded, refresh and try again."
          >
            <div className="flex flex-wrap gap-2">
              {canApprove && (
                <Button
                  type="button"
                  onClick={() => openAction("approve")}
                  className="bg-forest text-limestone hover:bg-[#1e4a3f]"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Approve & assign
                </Button>
              )}
              {canReassign && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openAction("reassign")}
                  className="border-border bg-white text-forest"
                >
                  <UserCog className="size-4" aria-hidden="true" />
                  Reassign operator
                </Button>
              )}
              {canReject && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openAction("reject")}
                  className="border-[#f0c2bd] bg-white text-error hover:bg-error-soft hover:text-error"
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  Reject request
                </Button>
              )}
              {canCancel && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openAction("cancel")}
                  className="border-[#efd9a8] bg-white text-warning hover:bg-warning-soft hover:text-warning"
                >
                  <Ban className="size-4" aria-hidden="true" />
                  Cancel request
                </Button>
              )}
              {canDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDeleteOpen(true)}
                  className="text-error hover:bg-error-soft hover:text-error"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete permanently
                </Button>
              )}
              {canApprove && (
                <p className="w-full text-xs leading-relaxed text-muted-foreground">
                  Rejection and cancellation are available while the request is REQUESTED. Once approved, it can be
                  reassigned, cancelled (APPROVED / SCHEDULED) or rejected (APPROVED). Collection, payment and recycling
                  are handled by the assigned operator.
                </p>
              )}
            </div>
          </SectionCard>
        )}

        {request.status === "REJECTED" && (
          <InlineNotice tone="error" title="Request rejected">
            {request.rejectionReason
              ? `Reason given to the customer: ${request.rejectionReason}`
              : "This request was rejected."}
          </InlineNotice>
        )}
        {request.status === "CANCELLED" && (
          <InlineNotice tone="warning" title="Request cancelled">
            The request was cancelled before collection. No payment or recycling can be recorded.
          </InlineNotice>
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
              <SectionCard title="Collection record" description="Recorded by the operator at pickup.">
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  {request.collectionDate && (
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Collection date
                      </dt>
                      <dd className="mt-1 text-carbon">{formatDateOnly(request.collectionDate)}</dd>
                    </div>
                  )}
                  {request.collectionNotes && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-carbon">{request.collectionNotes}</dd>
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

            <SectionCard
              title="Recycling tracking"
              description={`${summary.processedCategories} of ${summary.totalCategories} categories processed${summary.allProcessed ? " — complete" : ""}.`}
            >
              <RecyclingTracker records={request.recycling.records} summary={summary} />
              {request.recycling.records.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Recycle className="size-3.5 text-forest" aria-hidden="true" />
                  Recyclable {summary.totalRecyclableWeight / 1000} kg · Non-recyclable{" "}
                  {summary.totalNonRecyclableWeight / 1000} kg
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Payment records"
              description="Every payment attempt for this request. Only PAID records count as verified revenue."
            >
              {payments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
                  No payment records exist for this request yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Transaction</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Paid / failed at</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            <span className="font-mono text-xs text-carbon">{payment.transactionId}</span>
                            {payment.failureReason && (
                              <p className="mt-0.5 text-xs text-error">{payment.failureReason}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-sm font-medium text-carbon">
                            {formatMoney(payment.amount)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge kind="payment" status={payment.status} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {payment.method ?? "—"}
                            {payment.gatewayValidationReference && (
                              <span className="mt-0.5 block font-mono text-[11px]">
                                Ref {payment.gatewayValidationReference}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {payment.paidAt
                              ? `Paid ${formatDateTime(payment.paidAt)}`
                              : payment.status === "PENDING"
                                ? `Created ${formatDateTime(payment.createdAt)}`
                                : formatDateTime(payment.updatedAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </SectionCard>

            <SectionCard title="Timeline" description="Every status change on this request, newest last.">
              <RequestTimeline timeline={request.timeline} />
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard
              title="Customer"
              actions={
                customer ? (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <UserRound className="size-3.5" aria-hidden="true" />
                    CUSTOMER
                  </span>
                ) : undefined
              }
            >
              {customer ? (
                <div className="space-y-2.5 text-sm">
                  <p className="font-medium text-carbon">{customer.name}</p>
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
                    <p className="flex items-center gap-2 break-all text-xs text-muted-foreground">
                      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                      {customer.email}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Customer summary is not included in this response.</p>
              )}
            </SectionCard>

            <SectionCard title="Assigned operator">
              {operator ? (
                <div className="space-y-2.5 text-sm">
                  <p className="font-medium text-carbon">{operator.name}</p>
                  {operator.phone && (
                    <p className="flex items-center gap-2 text-carbon">
                      <Phone className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      {operator.phone}
                    </p>
                  )}
                  {operator.email && (
                    <p className="flex items-center gap-2 break-all text-xs text-muted-foreground">
                      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                      {operator.email}
                    </p>
                  )}
                </div>
              ) : (
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Users className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  No operator is assigned to this request yet.
                </p>
              )}
            </SectionCard>

            <SectionCard title="Pickup details">
              <PickupDetails pickup={request.pickup} />
            </SectionCard>

            <SectionCard title="Fee & payment">
              <FeeSummary request={request} />
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CircleDollarSign className="size-3.5" aria-hidden="true" />
                  Payment status
                </span>
                <StatusBadge kind="payment" status={request.paymentStatus} />
              </div>
            </SectionCard>

            <div className="rounded-2xl border border-border bg-white p-5 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Service area: {request.pickup.city} · {request.pickup.address}
              </p>
              <p className="mt-2 flex items-start gap-2">
                <RefreshCw className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                Refresh to see changes made by the customer, operator or payment gateway.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refreshAll()}
                className="mt-3 border-border bg-white text-forest"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Refresh request
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Approve / Reassign / Reject / Cancel dialog */}
      <Dialog open={Boolean(action)} onOpenChange={(open) => !open && closeAction()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">{actionTitle}</DialogTitle>
            <DialogDescription>{actionDescription}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {actionError && (
              <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
                {actionError}
              </p>
            )}
            {(action === "approve" || action === "reassign") && (
              <>
                {action === "reassign" && operator && (
                  <p className="rounded-xl bg-limestone/70 px-3.5 py-2.5 text-xs text-muted-foreground">
                    Currently assigned to <span className="font-medium text-carbon">{operator.name}</span>.
                  </p>
                )}
                {operatorsQuery.isError ? (
                  <InlineNotice tone="error" title="Operators could not be loaded">
                    {getErrorMessage(operatorsQuery.error, "The operator list is unavailable.")}{" "}
                    <button
                      type="button"
                      onClick={() => void operatorsQuery.refetch()}
                      className="font-medium underline underline-offset-2"
                    >
                      Try again
                    </button>
                  </InlineNotice>
                ) : (
                  <OperatorSelect
                    id="admin-action-operator"
                    operators={operators}
                    value={operatorId}
                    onChange={setOperatorId}
                    loading={operatorsQuery.isPending}
                  />
                )}
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Only active operators can be assigned. Inactive operators are excluded by the server even if the list
                  is stale.
                </p>
              </>
            )}

            {action === "reject" && (
              <div className="space-y-1.5">
                <Label htmlFor="admin-reject-reason">Rejection reason</Label>
                <Textarea
                  id="admin-reject-reason"
                  rows={3}
                  maxLength={500}
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="Explain clearly why this request cannot be accepted (3–500 characters)."
                  aria-invalid={Boolean(actionError)}
                  className="border-input bg-white"
                />
                <p className="text-xs text-muted-foreground">{rejectReason.trim().length}/500 characters · required</p>
              </div>
            )}

            {action === "cancel" && (
              <div className="space-y-1.5">
                <Label htmlFor="admin-cancel-reason">Cancellation reason (optional)</Label>
                <Textarea
                  id="admin-cancel-reason"
                  rows={3}
                  maxLength={500}
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  placeholder="Optional note recorded on the timeline (3–500 characters if provided)."
                  aria-invalid={Boolean(actionError)}
                  className="border-input bg-white"
                />
                <p className="text-xs text-muted-foreground">
                  {cancelReason.trim().length}/500 characters · leave blank to cancel without a note
                </p>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closeAction}
                disabled={pending}
                className="border-border bg-white text-forest"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void runAction()}
                disabled={
                  pending ||
                  ((action === "approve" || action === "reassign") &&
                    (!operatorId || operatorsQuery.isPending || operatorsQuery.isError))
                }
                className={
                  action === "reject"
                    ? "bg-error text-white hover:bg-[#a23a32]"
                    : action === "cancel"
                      ? "bg-warning text-white hover:bg-[#946a1f]"
                      : "bg-forest text-limestone hover:bg-[#1e4a3f]"
                }
              >
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {pending
                  ? "Working…"
                  : action === "approve"
                    ? "Approve & assign"
                    : action === "reassign"
                      ? "Reassign operator"
                      : action === "reject"
                        ? "Reject request"
                        : "Cancel request"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => !deleting && setDeleteOpen(open)}
        title={`Delete request ${request.requestNumber}?`}
        description="This permanently removes the request and cannot be undone. Requests with collection, payment or recycling records cannot be deleted — the server will refuse."
        confirmLabel={deleting ? "Deleting…" : "Delete permanently"}
        destructive
        pending={deleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
