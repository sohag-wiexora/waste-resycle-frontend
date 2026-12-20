"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ClipboardList,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ImageUpload } from "@/components/shared/image-upload";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, InlineNotice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createCustomerRequest, listPublicAreas, listPublicCategories } from "@/lib/api";
import { ApiError, getErrorMessage, getFieldErrors } from "@/lib/api/http";
import { formatDateOnly, formatMoney, todayDateInput } from "@/lib/format";
import { kgInputToGrams, mapPickupServerFieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { LIMITS, TIME_SLOTS, TIME_SLOT_LABELS, type TimeSlot, type UploadedAsset } from "@/types/api";

interface ItemFormValues {
  categoryId: string;
  weightKg: string;
  description: string;
}

interface PickupFormValues {
  items: ItemFormValues[];
  address: string;
  areaId: string;
  city: string;
  preferredDate: string;
  preferredTimeSlot: TimeSlot;
  instructions: string;
}

const WIZARD_STEPS = [
  { number: 1, title: "Waste items", description: "Categories & estimated weights", icon: ClipboardList },
  { number: 2, title: "Pickup details", description: "Address, area & preferred time", icon: MapPin },
  { number: 3, title: "Photos & notes", description: "Optional photos and instructions", icon: ImagePlus },
  { number: 4, title: "Review & submit", description: "Check everything before sending", icon: Send },
] as const;

export default function RequestPickupPage() {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [step, setStep] = useState(1);

  const categoriesQuery = useQuery({
    queryKey: ["public", "categories", "all-active"],
    queryFn: () => listPublicCategories({ page: 1, limit: 100 }),
  });
  const areasQuery = useQuery({
    queryKey: ["public", "areas", "all-active"],
    queryFn: () => listPublicAreas({ page: 1, limit: 100 }),
  });

  const categories = useMemo(() => categoriesQuery.data?.items ?? [], [categoriesQuery.data]);
  const areas = useMemo(() => areasQuery.data?.items ?? [], [areasQuery.data]);

  const form = useForm<PickupFormValues>({
    defaultValues: {
      items: [{ categoryId: "", weightKg: "", description: "" }],
      address: "",
      areaId: "",
      city: "",
      preferredDate: "",
      preferredTimeSlot: "MORNING",
      instructions: "",
    },
  });
  const { register, control, handleSubmit, setError, clearErrors, watch, setValue, getValues, formState } = form;
  const { errors } = formState;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  // Uploaded assets are tracked by the stable field id (not array index).
  const [uploaded, setUploaded] = useState<Record<string, UploadedAsset | null>>({});
  const items = watch("items");
  const selectedAreaId = watch("areaId");
  const preferredDate = watch("preferredDate");
  const preferredTimeSlot = watch("preferredTimeSlot");
  const address = watch("address");
  const city = watch("city");
  const instructions = watch("instructions");
  const selectedCategoryIds = items.map((item) => item.categoryId);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const handleAreaChange = (areaId: string) => {
    setValue("areaId", areaId, { shouldValidate: false });
    const area = areas.find((candidate) => candidate.id === areaId);
    if (area) setValue("city", area.cityOrDistrict, { shouldValidate: false });
  };

  /* ------------------------- Per-step client validation ------------------------- */

  const validateItems = (values: PickupFormValues): boolean => {
    let valid = true;
    clearErrors(
      values.items.flatMap((_, index) => [
        `items.${index}.categoryId` as FieldPath<PickupFormValues>,
        `items.${index}.weightKg` as FieldPath<PickupFormValues>,
        `items.${index}.description` as FieldPath<PickupFormValues>,
      ]),
    );
    if (values.items.length === 0) {
      toast.error("Add at least one waste category.");
      return false;
    }
    if (values.items.length > LIMITS.MAX_REQUEST_ITEMS) {
      toast.error(`At most ${LIMITS.MAX_REQUEST_ITEMS} categories are allowed per request.`);
      return false;
    }
    const seen = new Set<string>();
    values.items.forEach((item, index) => {
      if (!item.categoryId) {
        setError(`items.${index}.categoryId`, { message: "Choose a waste category" });
        valid = false;
      } else if (seen.has(item.categoryId)) {
        setError(`items.${index}.categoryId`, { message: "This category is already in the request" });
        valid = false;
      } else {
        seen.add(item.categoryId);
      }
      if (kgInputToGrams(item.weightKg) === null) {
        setError(`items.${index}.weightKg`, {
          message: "Enter a weight between 0.001 and 1000 kg (up to 3 decimals)",
        });
        valid = false;
      }
      if (item.description.trim().length > 500) {
        setError(`items.${index}.description`, { message: "Description must be 500 characters or fewer" });
        valid = false;
      }
    });
    return valid;
  };

  const validatePickup = (values: PickupFormValues): boolean => {
    let valid = true;
    clearErrors(["address", "areaId", "city", "preferredDate"]);
    const trimmedAddress = values.address.trim();
    if (trimmedAddress.length < 5 || trimmedAddress.length > 500) {
      setError("address", { message: "Enter a full pickup address (5–500 characters)" });
      valid = false;
    }
    if (!values.areaId) {
      setError("areaId", { message: "Choose your service area" });
      valid = false;
    }
    const trimmedCity = values.city.trim();
    if (trimmedCity.length < 2 || trimmedCity.length > 120) {
      setError("city", { message: "Enter your city (2–120 characters)" });
      valid = false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.preferredDate)) {
      setError("preferredDate", { message: "Choose a preferred pickup date" });
      valid = false;
    }
    return valid;
  };

  const validateInstructions = (values: PickupFormValues): boolean => {
    clearErrors("instructions");
    if (values.instructions.trim().length > 1000) {
      setError("instructions", { message: "Instructions must be 1000 characters or fewer" });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    const values = getValues();
    if (step === 1) {
      if (!validateItems(values)) {
        toast.error("Please fix the highlighted waste item fields.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!validatePickup(values)) {
        toast.error("Please fix the highlighted pickup details.");
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!validateInstructions(values)) {
        toast.error("Please shorten your instructions.");
        return;
      }
      setStep(4);
    }
  };

  /* ------------------------------ Submit handler ------------------------------ */

  const onSubmit = handleSubmit(async (values) => {
    const itemsValid = validateItems(values);
    const pickupValid = validatePickup(values);
    const instructionsValid = validateInstructions(values);
    if (!itemsValid) {
      setStep(1);
      toast.error("Please fix the highlighted waste item fields.");
      return;
    }
    if (!pickupValid) {
      setStep(2);
      toast.error("Please fix the highlighted pickup details.");
      return;
    }
    if (!instructionsValid) {
      setStep(3);
      toast.error("Please shorten your instructions.");
      return;
    }

    const mappedItems = values.items.map((item, index) => {
      const grams = kgInputToGrams(item.weightKg) ?? 0;
      const description = item.description.trim();
      const asset = uploaded[fields[index]?.id ?? ""] ?? null;
      return {
        categoryId: item.categoryId,
        estimatedWeight: grams,
        ...(description ? { description } : {}),
        ...(asset ? { wasteImageUrl: asset.url, imagePublicId: asset.publicId } : {}),
      };
    });

    const requestAddress = values.address.trim();
    const requestCity = values.city.trim();
    const requestInstructions = values.instructions.trim();

    try {
      const result = await createCustomerRequest({
        items: mappedItems,
        pickup: {
          address: requestAddress,
          areaId: values.areaId,
          city: requestCity,
          preferredDate: values.preferredDate,
          preferredTimeSlot: values.preferredTimeSlot,
          ...(requestInstructions ? { instructions: requestInstructions } : {}),
        },
      });
      toast.success(`Request ${result.request.requestNumber} submitted for review`);
      router.push(`/dashboard/requests/${result.request.id}`);
    } catch (error) {
      const message = getErrorMessage(error, "Could not submit your pickup request.");
      const fieldErrors =
        error instanceof ApiError
          ? mapPickupServerFieldErrors(getFieldErrors(error), values.items.length)
          : {};
      const paths = Object.keys(fieldErrors);
      if (paths.length > 0) {
        paths.forEach((path) => {
          setError(path as FieldPath<PickupFormValues>, { message: fieldErrors[path] }, { shouldFocus: false });
        });
        if (paths.some((path) => path.startsWith("items."))) setStep(1);
        else if (paths.some((path) => path === "instructions")) setStep(3);
        else setStep(2);
        toast.error("Please fix the highlighted fields.");
        return;
      }
      toast.error(message);
      setError("root", { message });
    }
  });

  /* ------------------------------- Data states ------------------------------- */

  if (categoriesQuery.isPending || areasQuery.isPending) {
    return (
      <>
        <PageHeader title="Request a pickup" description="Loading live categories and service areas…" />
        <div className="space-y-4" role="status" aria-label="Loading pickup form">
          <div className="h-20 animate-pulse rounded-2xl bg-white" />
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
          <div className="h-56 animate-pulse rounded-2xl bg-white" />
        </div>
      </>
    );
  }

  if (categoriesQuery.isError || areasQuery.isError) {
    return (
      <>
        <PageHeader title="Request a pickup" />
        <ErrorState
          error={categoriesQuery.error ?? areasQuery.error}
          title="Pickup options could not be loaded"
          onRetry={() => {
            void categoriesQuery.refetch();
            void areasQuery.refetch();
          }}
        />
      </>
    );
  }

  if (categories.length === 0 || areas.length === 0) {
    return (
      <>
        <PageHeader title="Request a pickup" />
        <InlineNotice tone="warning" title="Pickup requests are not open yet">
          {categories.length === 0
            ? "No active waste categories are published yet. A LOOPWISE administrator must publish at least one active category before requests can be submitted."
            : "No active service areas are published yet. A LOOPWISE administrator must publish at least one active service area before requests can be submitted."}
        </InlineNotice>
      </>
    );
  }

  const selectedArea = areas.find((candidate) => candidate.id === selectedAreaId);
  const uploadedCount = fields.filter((field) => Boolean(uploaded[field.id])).length;
  const activeStep = WIZARD_STEPS[step - 1];

  /* --------------------------------- Render --------------------------------- */

  return (
    <>
      <PageHeader
        eyebrow="New pickup"
        title="Request a pickup"
        description="Four quick steps: choose your waste items, add pickup details and optional photos, then review and submit."
        actions={
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/dashboard">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to dashboard
            </Link>
          </Button>
        }
      />

      <ol className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Pickup request steps">
        {WIZARD_STEPS.map((wizardStep) => {
          const Icon = wizardStep.icon;
          const complete = wizardStep.number < step;
          const current = wizardStep.number === step;
          return (
            <li key={wizardStep.number}>
              <button
                type="button"
                onClick={() => {
                  if (complete) setStep(wizardStep.number);
                }}
                disabled={!complete && !current}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex h-full w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                  current
                    ? "border-forest bg-forest text-limestone"
                    : complete
                      ? "border-forest/25 bg-white text-forest hover:bg-limestone"
                      : "cursor-not-allowed border-border bg-white/70 text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold",
                    current ? "bg-lime text-forest" : complete ? "bg-forest text-lime" : "bg-limestone text-muted-foreground",
                  )}
                  aria-hidden="true"
                >
                  {complete ? <Check className="size-4" /> : <Icon className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-mono uppercase tracking-wider opacity-70">
                    Step {wizardStep.number} of {WIZARD_STEPS.length}
                  </span>
                  <span className="block text-sm font-semibold">{wizardStep.title}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {errors.root?.message && (
          <InlineNotice tone="error" title="Request not submitted">
            {errors.root.message}
          </InlineNotice>
        )}

        <h2 ref={headingRef} tabIndex={-1} className="sr-only" aria-live="polite">
          Step {step} of {WIZARD_STEPS.length}: {activeStep.title}
        </h2>

        {/* Step 1 — Waste items */}
        {step === 1 && (
          <section
            className="rounded-2xl border border-border bg-white p-5 sm:p-6 animate-fade-up"
            aria-labelledby="waste-items-heading"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="waste-items-heading" className="font-heading text-lg font-semibold text-forest">
                  1. Waste items
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Add each category once. Up to {LIMITS.MAX_REQUEST_ITEMS} categories per request.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-border bg-white text-forest"
                disabled={fields.length >= LIMITS.MAX_REQUEST_ITEMS}
                onClick={() => append({ categoryId: "", weightKg: "", description: "" })}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add category
              </Button>
            </div>

            <div className="mt-5 space-y-4">
              {fields.map((field, index) => {
                const chosen = items[index]?.categoryId;
                const category = categories.find((candidate) => candidate.id === chosen);
                const uniqueFieldId = field.id;
                return (
                  <fieldset key={field.id} className="rounded-xl border border-border bg-limestone/40 p-4">
                    <legend className="px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-forest/70">
                      Item {index + 1}
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr_auto] sm:items-start">
                      <div className="space-y-1.5">
                        <Label htmlFor={`item-category-${uniqueFieldId}`}>Waste category</Label>
                        <Select
                          value={items[index]?.categoryId ?? ""}
                          onValueChange={(value) =>
                            setValue(`items.${index}.categoryId`, value, { shouldValidate: true })
                          }
                        >
                          <SelectTrigger
                            id={`item-category-${uniqueFieldId}`}
                            aria-invalid={Boolean(errors.items?.[index]?.categoryId)}
                            className="h-10 w-full border-input bg-white"
                          >
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                          <SelectContent className="bg-white">
                            {categories.map((option) => (
                              <SelectItem
                                key={option.id}
                                value={option.id}
                                disabled={
                                  option.id !== items[index]?.categoryId &&
                                  selectedCategoryIds.includes(option.id)
                                }
                              >
                                {option.name} · {formatMoney(option.pricePerKg)}/kg
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.items?.[index]?.categoryId && (
                          <p className="text-sm text-error">{errors.items[index]?.categoryId?.message}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`item-weight-${uniqueFieldId}`}>Estimated weight (kg)</Label>
                        <Input
                          id={`item-weight-${uniqueFieldId}`}
                          inputMode="decimal"
                          placeholder="e.g. 2.5"
                          aria-invalid={Boolean(errors.items?.[index]?.weightKg)}
                          className="h-10 border-input bg-white"
                          {...register(`items.${index}.weightKg`)}
                        />
                        {errors.items?.[index]?.weightKg && (
                          <p className="text-sm text-error">{errors.items[index]?.weightKg?.message}</p>
                        )}
                      </div>

                      <div className="sm:pt-6">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={fields.length <= 1}
                          onClick={() => {
                            setUploaded((prev) => {
                              const next = { ...prev };
                              delete next[field.id];
                              return next;
                            });
                            remove(index);
                          }}
                          className="text-error hover:bg-error-soft hover:text-error"
                          aria-label={`Remove item ${index + 1}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    </div>

                    {category && (
                      <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-muted-foreground">
                        <span className="font-medium text-carbon">{category.name}</span> is charged at{" "}
                        {formatMoney(category.pricePerKg)} per kg. The final fee uses the actual weight recorded at
                        collection, calculated by the server.
                      </p>
                    )}

                    <div className="mt-4 space-y-1.5">
                      <Label htmlFor={`item-description-${uniqueFieldId}`}>Description (optional)</Label>
                      <Textarea
                        id={`item-description-${uniqueFieldId}`}
                        rows={2}
                        placeholder="e.g. Rinsed plastic bottles, flattened"
                        aria-invalid={Boolean(errors.items?.[index]?.description)}
                        className="border-input bg-white"
                        {...register(`items.${index}.description`)}
                      />
                      {errors.items?.[index]?.description && (
                        <p className="text-sm text-error">{errors.items[index]?.description?.message}</p>
                      )}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </section>
        )}

        {/* Step 2 — Pickup details */}
        {step === 2 && (
          <section
            className="rounded-2xl border border-border bg-white p-5 sm:p-6 animate-fade-up"
            aria-labelledby="pickup-details-heading"
          >
            <h2 id="pickup-details-heading" className="flex items-center gap-2 font-heading text-lg font-semibold text-forest">
              <MapPin className="size-5" aria-hidden="true" />
              2. Pickup details
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Your preferred date and time slot are confirmed later by the assigned operator.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pickup-address">Full pickup address</Label>
                <Textarea
                  id="pickup-address"
                  rows={3}
                  placeholder="House / flat, road, landmark, neighbourhood"
                  aria-invalid={Boolean(errors.address)}
                  className="border-input bg-white"
                  {...register("address")}
                />
                {errors.address && <p className="text-sm text-error">{errors.address.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pickup-area">Service area</Label>
                <Select value={selectedAreaId} onValueChange={handleAreaChange}>
                  <SelectTrigger
                    id="pickup-area"
                    aria-invalid={Boolean(errors.areaId)}
                    className="h-10 w-full border-input bg-white"
                  >
                    <SelectValue placeholder="Select your area" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {areas.map((area) => (
                      <SelectItem key={area.id} value={area.id}>
                        {area.areaName} · {area.cityOrDistrict}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.areaId && <p className="text-sm text-error">{errors.areaId.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pickup-city">City</Label>
                <Input
                  id="pickup-city"
                  placeholder="e.g. Dhaka"
                  aria-invalid={Boolean(errors.city)}
                  className="h-10 border-input bg-white"
                  {...register("city")}
                />
                {errors.city && <p className="text-sm text-error">{errors.city.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pickup-date" className="flex items-center gap-1.5">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  Preferred date
                </Label>
                <Input
                  id="pickup-date"
                  type="date"
                  min={todayDateInput()}
                  aria-invalid={Boolean(errors.preferredDate)}
                  className="h-10 border-input bg-white"
                  {...register("preferredDate")}
                />
                {errors.preferredDate && <p className="text-sm text-error">{errors.preferredDate.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pickup-slot">Preferred time slot</Label>
                <Select
                  value={preferredTimeSlot}
                  onValueChange={(value) => setValue("preferredTimeSlot", value as TimeSlot)}
                >
                  <SelectTrigger id="pickup-slot" className="h-10 w-full border-input bg-white">
                    <SelectValue placeholder="Select a time slot" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {TIME_SLOTS.map((slot) => (
                      <SelectItem key={slot} value={slot}>
                        {TIME_SLOT_LABELS[slot]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>
        )}

        {/* Step 3 — Photos & instructions */}
        {step === 3 && (
          <section
            className="rounded-2xl border border-border bg-white p-5 sm:p-6 animate-fade-up"
            aria-labelledby="media-heading"
          >
            <h2 id="media-heading" className="flex items-center gap-2 font-heading text-lg font-semibold text-forest">
              <ImagePlus className="size-5" aria-hidden="true" />
              3. Photos &amp; instructions
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Photos help the operator identify your waste (optional, up to 5 MB each).
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {fields.map((field, index) => {
                const item = items[index];
                const category = categories.find((candidate) => candidate.id === item?.categoryId);
                return (
                  <div key={field.id} className="rounded-xl border border-border bg-limestone/40 p-4">
                    <ImageUpload
                      purpose="WASTE_IMAGE"
                      label={`Item ${index + 1}: ${category?.name ?? "Waste"} photo (optional)`}
                      description="JPEG, PNG or WebP · up to 5 MB"
                      value={uploaded[field.id] ?? null}
                      onChange={(asset) => setUploaded((prev) => ({ ...prev, [field.id]: asset }))}
                    />
                    {item?.weightKg && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Estimated weight: <span className="font-medium text-carbon">{item.weightKg} kg</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 space-y-1.5">
              <Label htmlFor="pickup-instructions">Instructions for the operator (optional)</Label>
              <Textarea
                id="pickup-instructions"
                rows={3}
                placeholder="Gate code, best time to call, where the bags will be kept…"
                aria-invalid={Boolean(errors.instructions)}
                className="border-input bg-white"
                {...register("instructions")}
              />
              {errors.instructions && <p className="text-sm text-error">{errors.instructions.message}</p>}
              <p className="text-xs text-muted-foreground">Up to 1000 characters.</p>
            </div>
          </section>
        )}

        {/* Step 4 — Review & submit */}
        {step === 4 && (
          <div className="space-y-6 animate-fade-up">
            <section
              className="rounded-2xl border border-border bg-white p-5 sm:p-6"
              aria-labelledby="review-items-heading"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="review-items-heading" className="font-heading text-lg font-semibold text-forest">
                  4. Review your request
                </h2>
                <Button type="button" variant="outline" size="sm" className="border-border bg-white text-forest" onClick={() => setStep(1)}>
                  Edit items
                </Button>
              </div>
              <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
                {items.map((item, index) => {
                  const category = categories.find((candidate) => candidate.id === item.categoryId);
                  const hasPhoto = Boolean(uploaded[fields[index]?.id ?? ""]);
                  return (
                    <li key={fields[index]?.id ?? index} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium text-forest">{category?.name ?? "Category"}</p>
                        <p className="text-sm text-carbon">
                          Estimated weight: {item.weightKg ? `${item.weightKg} kg` : "—"}
                        </p>
                        {item.description.trim() && (
                          <p className="mt-1 text-xs text-muted-foreground">{item.description.trim()}</p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {hasPhoto ? "Photo attached" : "No photo attached"}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-xs text-carbon">
                        {category ? `${formatMoney(category.pricePerKg)} / kg` : "—"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              className="rounded-2xl border border-border bg-white p-5 sm:p-6"
              aria-labelledby="review-pickup-heading"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="review-pickup-heading" className="font-heading text-lg font-semibold text-forest">
                  Pickup details
                </h2>
                <Button type="button" variant="outline" size="sm" className="border-border bg-white text-forest" onClick={() => setStep(2)}>
                  Edit pickup
                </Button>
              </div>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Address</dt>
                  <dd className="mt-0.5 text-carbon">{address.trim() || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Service area</dt>
                  <dd className="mt-0.5 text-carbon">
                    {selectedArea ? `${selectedArea.areaName} · ${selectedArea.cityOrDistrict}` : city.trim() || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">City</dt>
                  <dd className="mt-0.5 text-carbon">{city.trim() || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Preferred date</dt>
                  <dd className="mt-0.5 text-carbon">{preferredDate ? formatDateOnly(preferredDate) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Preferred time slot</dt>
                  <dd className="mt-0.5 text-carbon">{TIME_SLOT_LABELS[preferredTimeSlot]}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Instructions</dt>
                  <dd className="mt-0.5 text-carbon">{instructions.trim() || "—"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Photos</dt>
                  <dd className="mt-0.5 text-carbon">
                    {uploadedCount} of {fields.length} items {uploadedCount === 1 ? "has a photo" : "have photos"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-forest/15 bg-[#eef3e2] p-5 sm:p-6" aria-labelledby="review-fee-heading">
              <h2 id="review-fee-heading" className="font-heading text-lg font-semibold text-forest">
                Estimated fee — calculated by the server
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-carbon">
                The LOOPWISE server calculates your estimated fee when you submit, using the current published
                per-kilogram prices shown above and your estimated weights. No fee is calculated in your browser.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                After collection, the final fee is recalculated by the server from the actual weights recorded at your
                doorstep. Nothing is charged until you complete payment on the secure gateway.
              </p>
            </section>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
            Submitting creates a request in <span className="font-mono text-carbon">REQUESTED</span> status. No fee is
            charged until the waste is collected and weighed, and payment is made on the secure gateway.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild type="button" variant="ghost" className="text-forest hover:bg-white">
              <Link href="/dashboard">Cancel</Link>
            </Button>
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => setStep((current) => Math.max(1, current - 1))}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back
              </Button>
            )}
            {step < 4 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="bg-forest text-limestone hover:bg-[#1e4a3f]"
              >
                Continue
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={formState.isSubmitting}
                className="bg-forest text-limestone hover:bg-[#1e4a3f]"
              >
                {formState.isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                {formState.isSubmitting ? "Submitting…" : "Submit pickup request"}
              </Button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
