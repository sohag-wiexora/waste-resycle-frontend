"use client";

import { useState } from "react";
import { Loader2, Scale } from "lucide-react";
import { toast } from "sonner";
import { ImageUpload } from "@/components/shared/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { recordOperatorCollection } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatMoney, todayDateInput } from "@/lib/format";
import { kgInputToGrams } from "@/lib/validation";
import type { RequestDetail, UploadedAsset } from "@/types/api";

export function CollectionForm({ request, onDone }: { request: RequestDetail; onDone: () => Promise<void> }) {
  const [weights, setWeights] = useState<Record<string, string>>(() =>
    Object.fromEntries(request.items.map((item) => [item.categoryId, ""])),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [collectionDate, setCollectionDate] = useState(todayDateInput());
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<UploadedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const errors: Record<string, string> = {};
    const items = request.items.map((item) => {
      const grams = kgInputToGrams(weights[item.categoryId] ?? "");
      if (grams === null) {
        errors[item.categoryId] = "Enter actual weight in kg (0.001–1000 kg, up to 3 decimals)";
      }
      return { categoryId: item.categoryId, actualWeight: grams ?? 0 };
    });
    const today = todayDateInput();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(collectionDate) || collectionDate > today) {
      errors.collectionDate = "Collection date cannot be in the future.";
    }
    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 1000) {
      errors.notes = "Notes must be 1000 characters or fewer.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields before saving.");
      return;
    }

    setSaving(true);
    try {
      await recordOperatorCollection(request.id, {
        items,
        ...(trimmedNotes ? { collectionNotes: trimmedNotes } : {}),
        ...(collectionDate ? { collectionDate } : {}),
        ...(proof ? { collectionProofUrl: proof.url, collectionProofPublicId: proof.publicId } : {}),
      });
      toast.success("Collection recorded — the server has calculated the final fee");
      await onDone();
    } catch (err) {
      const message = getErrorMessage(err, "Could not record the collection.");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Weigh each category as collected. The server calculates the final fee from the actual weights and the category
        price saved on the request, then moves the request to{" "}
        <span className="font-mono text-xs text-carbon">AWAITING_PAYMENT</span>.
      </p>
      {error && (
        <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
          {error}
        </p>
      )}

      <div className="space-y-3">
        {request.items.map((item) => (
          <div key={item.categoryId} className="rounded-xl border border-border bg-limestone/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-heading text-sm font-semibold text-forest">{item.categoryNameSnapshot}</p>
                <p className="text-xs text-muted-foreground">
                  Estimated {item.estimatedWeight / 1000} kg · {formatMoney(item.savedUnitPrice)}/kg
                </p>
              </div>
              <div className="w-40 space-y-1">
                <Label htmlFor={`collect-${item.categoryId}`} className="text-xs">
                  Actual weight (kg)
                </Label>
                <Input
                  id={`collect-${item.categoryId}`}
                  inputMode="decimal"
                  placeholder="e.g. 3.25"
                  value={weights[item.categoryId] ?? ""}
                  onChange={(event) =>
                    setWeights((prev) => ({ ...prev, [item.categoryId]: event.target.value }))
                  }
                  aria-invalid={Boolean(fieldErrors[item.categoryId])}
                  className="h-9 border-input bg-white"
                />
              </div>
            </div>
            {fieldErrors[item.categoryId] && (
              <p className="mt-1.5 text-sm text-error">{fieldErrors[item.categoryId]}</p>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="collection-date">Collection date</Label>
          <Input
            id="collection-date"
            type="date"
            max={todayDateInput()}
            value={collectionDate}
            onChange={(event) => setCollectionDate(event.target.value)}
            aria-invalid={Boolean(fieldErrors.collectionDate)}
            className="h-10 border-input bg-white"
          />
          {fieldErrors.collectionDate && <p className="text-sm text-error">{fieldErrors.collectionDate}</p>}
        </div>
        <div className="space-y-1.5">
          <ImageUpload
            purpose="COLLECTION_PROOF"
            requestId={request.id}
            label="Collection proof photo (optional)"
            description="JPEG, PNG or WebP · up to 5 MB"
            value={proof}
            onChange={setProof}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="collection-notes">Collection notes (optional)</Label>
        <Textarea
          id="collection-notes"
          rows={2}
          maxLength={1000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="e.g. Waste was clean and sorted as described"
          aria-invalid={Boolean(fieldErrors.notes)}
          className="border-input bg-white"
        />
        {fieldErrors.notes && <p className="text-sm text-error">{fieldErrors.notes}</p>}
      </div>

      <Button type="submit" disabled={saving} className="w-full bg-forest text-limestone hover:bg-[#1e4a3f] sm:w-auto">
        {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Scale className="size-4" aria-hidden="true" />}
        {saving ? "Recording collection…" : "Record collection & compute final fee"}
      </Button>
    </form>
  );
}
