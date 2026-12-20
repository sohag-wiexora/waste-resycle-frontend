"use client";

import { useMemo, useState } from "react";
import { Loader2, Recycle } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { updateOperatorRecycling } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateTime, formatWeight } from "@/lib/format";
import { RECYCLING_PROCESSING_STATUSES, type RecyclingProcessingStatus, type RecyclingRecord, type RecyclingCenter, type RequestDetail } from "@/types/api";

const NONE = "NONE";

function kgAllowZeroToGrams(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,3})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const grams = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  if (!Number.isSafeInteger(grams) || grams < 0 || grams > 1_000_000) return null;
  return grams;
}

function gramsToKgInput(grams: number): string {
  return String(grams / 1000);
}

interface RowState {
  recyclable: string;
  nonRecyclable: string;
  centerId: string;
  notes: string;
  status: RecyclingProcessingStatus;
}

export function RecyclingForm({
  request,
  centers,
  onDone,
}: {
  request: RequestDetail;
  centers: RecyclingCenter[];
  onDone: () => Promise<void>;
}) {
  const recordsByCategory = useMemo(() => {
    const map = new Map<string, RecyclingRecord>();
    for (const record of request.recycling.records) map.set(record.categoryId, record);
    return map;
  }, [request.recycling.records]);

  const [rows, setRows] = useState<Record<string, RowState>>(() => {
    const initial: Record<string, RowState> = {};
    for (const item of request.items) {
      const existing = request.recycling.records.find((record) => record.categoryId === item.categoryId);
      initial[item.categoryId] = existing
        ? {
            recyclable: gramsToKgInput(existing.recyclableWeight),
            nonRecyclable: gramsToKgInput(existing.nonRecyclableWeight),
            centerId: existing.recyclingCenter?.id ?? "",
            notes: existing.processingNotes ?? "",
            status: existing.processingStatus === "PROCESSED" ? "PENDING" : existing.processingStatus,
          }
        : {
            recyclable: "",
            nonRecyclable: "",
            centerId: "",
            notes: "",
            status: "PENDING",
          };
    }
    return initial;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateRow = (categoryId: string, patch: Partial<RowState>) => {
    setRows((prev) => ({ ...prev, [categoryId]: { ...prev[categoryId], ...patch } }));
  };

  const pendingItems = request.items.filter((item) => recordsByCategory.get(item.categoryId)?.processingStatus !== "PROCESSED");
  const processedCount = request.items.length - pendingItems.length;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const nextErrors: Record<string, string> = {};
    const payload: Array<{
      categoryId: string;
      recyclableWeight: number;
      nonRecyclableWeight: number;
      recyclingCenterId?: string;
      processingNotes?: string;
      processingStatus: RecyclingProcessingStatus;
    }> = [];

    for (const item of pendingItems) {
      const row = rows[item.categoryId];
      const collected = item.actualWeight;
      if (!row || collected === null) {
        nextErrors[item.categoryId] = "Collected weight is not available for this category.";
        continue;
      }
      const recyclable = kgAllowZeroToGrams(row.recyclable);
      const nonRecyclable = kgAllowZeroToGrams(row.nonRecyclable);
      if (recyclable === null || nonRecyclable === null) {
        nextErrors[item.categoryId] = "Enter weights in kg (0–1000 kg, up to 3 decimals).";
        continue;
      }
      if (recyclable + nonRecyclable !== collected) {
        nextErrors[item.categoryId] = `Recyclable + non-recyclable must equal the collected weight of ${collected / 1000} kg.`;
        continue;
      }
      if (row.notes.trim().length > 1000) {
        nextErrors[item.categoryId] = "Processing notes must be 1000 characters or fewer.";
        continue;
      }
      payload.push({
        categoryId: item.categoryId,
        recyclableWeight: recyclable,
        nonRecyclableWeight: nonRecyclable,
        ...(row.centerId ? { recyclingCenterId: row.centerId } : {}),
        ...(row.notes.trim() ? { processingNotes: row.notes.trim() } : {}),
        processingStatus: row.status,
      });
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError("Fix the highlighted recycling records before saving.");
      return;
    }
    if (payload.length === 0) {
      toast.info("All categories are already processed.");
      return;
    }

    setSaving(true);
    try {
      await updateOperatorRecycling(request.id, payload);
      toast.success("Recycling records saved");
      await onDone();
    } catch (err) {
      const message = getErrorMessage(err, "Could not save recycling records.");
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {processedCount > 0 && (
        <p className="rounded-lg border border-[#bfe0cd] bg-success-soft px-3 py-2 text-xs text-success">
          {processedCount} of {request.items.length} categories are already processed and can no longer be edited.
        </p>
      )}

      {request.recycling.records.some((record) => record.processingStatus === "PROCESSED") && (
        <ul className="space-y-2">
          {request.recycling.records
            .filter((record) => record.processingStatus === "PROCESSED")
            .map((record) => (
              <li key={record.id} className="rounded-xl border border-border bg-limestone/50 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-sm font-semibold text-forest">
                    {record.categoryName ?? "Category"}
                  </span>
                  <StatusBadge kind="recycling" status="PROCESSED" />
                </div>
                <p className="mt-2 text-muted-foreground">
                  Recyclable <span className="font-medium text-carbon">{formatWeight(record.recyclableWeight)}</span> ·
                  Non-recyclable <span className="font-medium text-carbon">{formatWeight(record.nonRecyclableWeight)}</span>
                  {record.recyclingCenter ? ` · ${record.recyclingCenter.name}` : ""}
                </p>
                {record.processingNotes && <p className="mt-1 text-muted-foreground">{record.processingNotes}</p>}
                {record.processedAt && <p className="mt-1 text-muted-foreground">Processed {formatDateTime(record.processedAt)}</p>}
              </li>
            ))}
        </ul>
      )}

      {pendingItems.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
          Every category on this request is recorded and processed. The request can now be completed.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
              {formError}
            </p>
          )}

          {pendingItems.map((item) => {
            const row = rows[item.categoryId];
            if (!row) return null;
            const collected = item.actualWeight;
            const existing = recordsByCategory.get(item.categoryId);
            const error = errors[item.categoryId];
            return (
              <fieldset key={item.categoryId} className="rounded-xl border border-border bg-limestone/40 p-4">
                <legend className="px-1 font-heading text-sm font-semibold text-forest">
                  {item.categoryNameSnapshot}
                </legend>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Collected actual weight:{" "}
                    <span className="font-medium text-carbon">
                      {collected === null ? "Not recorded" : formatWeight(collected)}
                    </span>
                    {existing ? " · record saved, not yet processed" : ""}
                  </span>
                  {collected !== null && (
                    <span className="flex gap-1.5">
                      <button
                        type="button"
                        className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-forest hover:bg-limestone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() =>
                          updateRow(item.categoryId, {
                            recyclable: gramsToKgInput(collected),
                            nonRecyclable: "0",
                          })
                        }
                      >
                        All recyclable
                      </button>
                      <button
                        type="button"
                        className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-forest hover:bg-limestone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() =>
                          updateRow(item.categoryId, {
                            recyclable: "0",
                            nonRecyclable: gramsToKgInput(collected),
                          })
                        }
                      >
                        All non-recyclable
                      </button>
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`recyclable-${item.categoryId}`} className="text-xs">
                      Recyclable weight (kg)
                    </Label>
                    <Input
                      id={`recyclable-${item.categoryId}`}
                      inputMode="decimal"
                      placeholder="e.g. 2.5"
                      value={row.recyclable}
                      onChange={(event) => updateRow(item.categoryId, { recyclable: event.target.value })}
                      aria-invalid={Boolean(error)}
                      className="h-9 border-input bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`non-recyclable-${item.categoryId}`} className="text-xs">
                      Non-recyclable weight (kg)
                    </Label>
                    <Input
                      id={`non-recyclable-${item.categoryId}`}
                      inputMode="decimal"
                      placeholder="e.g. 0.25"
                      value={row.nonRecyclable}
                      onChange={(event) => updateRow(item.categoryId, { nonRecyclable: event.target.value })}
                      aria-invalid={Boolean(error)}
                      className="h-9 border-input bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`center-${item.categoryId}`} className="text-xs">
                      Recycling center (optional)
                    </Label>
                    <Select
                      value={row.centerId || NONE}
                      onValueChange={(value) =>
                        updateRow(item.categoryId, { centerId: value === NONE ? "" : value })
                      }
                    >
                      <SelectTrigger id={`center-${item.categoryId}`} className="h-9 w-full border-input bg-white">
                        <SelectValue placeholder="Select a center" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value={NONE}>Not specified</SelectItem>
                        {centers.map((center) => (
                          <SelectItem key={center.id} value={center.id}>
                            {center.name} · {center.location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`status-${item.categoryId}`} className="text-xs">
                      Processing status
                    </Label>
                    <Select
                      value={row.status}
                      onValueChange={(value) =>
                        updateRow(item.categoryId, { status: value as RecyclingProcessingStatus })
                      }
                    >
                      <SelectTrigger id={`status-${item.categoryId}`} className="h-9 w-full border-input bg-white">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {RECYCLING_PROCESSING_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status === "PENDING" ? "Pending processing" : "Processed"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor={`notes-${item.categoryId}`} className="text-xs">
                      Processing notes (optional)
                    </Label>
                    <Textarea
                      id={`notes-${item.categoryId}`}
                      rows={2}
                      maxLength={1000}
                      value={row.notes}
                      onChange={(event) => updateRow(item.categoryId, { notes: event.target.value })}
                      placeholder="Sorting outcome, contamination notes or destination details"
                      className="border-input bg-white"
                    />
                  </div>
                </div>
                {error && <p className="mt-2 text-sm text-error">{error}</p>}
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Processed records are locked and cannot be edited or reverted. Recyclable + non-recyclable must equal
                  the collected weight.
                </p>
              </fieldset>
            );
          })}

          <Button type="submit" disabled={saving} className="w-full bg-forest text-limestone hover:bg-[#1e4a3f] sm:w-auto">
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Recycle className="size-4" aria-hidden="true" />}
            {saving ? "Saving recycling records…" : "Save recycling records"}
          </Button>
        </form>
      )}
    </div>
  );
}
