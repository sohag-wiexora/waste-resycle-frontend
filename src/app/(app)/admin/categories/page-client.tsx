"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ImageUpload } from "@/components/shared/image-upload";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { RemoteImage } from "@/components/shared/remote-image";
import { parseSortValue, SortSelect } from "@/components/shared/sort-select";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateTime, formatMoney, minorToDecimalString } from "@/lib/format";
import { bdtInputToPoisha, categorySchema, type CategoryFormValues } from "@/lib/validation";
import { ACTIVE_STATUSES, type ActiveStatus, type AdminCategory, type UploadedAsset } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest created first" },
  { value: "createdAt:asc", label: "Oldest created first" },
  { value: "name:asc", label: "Name (A–Z)" },
  { value: "name:desc", label: "Name (Z–A)" },
  { value: "pricePerKg:desc", label: "Price per kg (high to low)" },
  { value: "pricePerKg:asc", label: "Price per kg (low to high)" },
  { value: "status:asc", label: "Status (A–Z)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

function CategoryFormDialog({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const editing = Boolean(category);
  const [image, setImage] = useState<UploadedAsset | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: category
      ? {
          name: category.name,
          description: category.description,
          pricePerKg: minorToDecimalString(category.pricePerKg),
          acceptedWasteExamples: category.acceptedWasteExamples.join("\n"),
          status: category.status,
        }
      : {
          name: "",
          description: "",
          pricePerKg: "",
          acceptedWasteExamples: "",
          status: "ACTIVE",
        },
  });

  const submit = async (values: CategoryFormValues) => {
    setFormError(null);
    setImageError(null);
    const pricePerKg = bdtInputToPoisha(values.pricePerKg);
    if (pricePerKg === null) {
      setFormError("Enter a price per kg between 0.01 and 100,000.00 BDT (up to 2 decimals).");
      return;
    }
    const imageUrl = image?.url ?? category?.imageUrl ?? null;
    const imagePublicId = image?.publicId ?? category?.imagePublicId ?? null;
    if (!imageUrl || !imagePublicId) {
      setImageError("Upload a category image before saving.");
      return;
    }
    const acceptedWasteExamples = values.acceptedWasteExamples
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter((item, index, list) => item.length > 0 && list.indexOf(item) === index);

    const body = {
      name: values.name.trim(),
      description: values.description.trim(),
      imageUrl,
      imagePublicId,
      acceptedWasteExamples,
      pricePerKg,
      status: values.status,
    };

    try {
      if (category) {
        const result = await updateAdminCategory(category.id, body);
        toast.success(`Category “${result.category.name}” updated`);
      } else {
        const result = await createAdminCategory(body);
        toast.success(`Category “${result.category.name}” created`);
      }
      await onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(error, "Could not save the category.");
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
          {formError}
        </p>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="category-name">Category name</Label>
        <Input
          id="category-name"
          placeholder="e.g. Plastic bottles"
          aria-invalid={Boolean(errors.name)}
          className="h-10 border-input bg-white"
          {...register("name")}
        />
        {errors.name && <p className="text-sm text-error">{errors.name.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category-description">Description</Label>
        <Textarea
          id="category-description"
          rows={3}
          placeholder="What belongs in this category and how customers should prepare it"
          aria-invalid={Boolean(errors.description)}
          className="border-input bg-white"
          {...register("description")}
        />
        {errors.description && <p className="text-sm text-error">{errors.description.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category-price">Price per kg (BDT)</Label>
          <Input
            id="category-price"
            inputMode="decimal"
            placeholder="e.g. 20.00"
            aria-invalid={Boolean(errors.pricePerKg)}
            className="h-10 border-input bg-white"
            {...register("pricePerKg")}
          />
          {errors.pricePerKg && <p className="text-sm text-error">{errors.pricePerKg.message}</p>}
          <p className="text-xs text-muted-foreground">Stored as integer poisha. Max 100,000.00 BDT per kg.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="category-status">Status</Label>
          <Select
            value={watch("status")}
            onValueChange={(value) => setValue("status", value as ActiveStatus)}
          >
            <SelectTrigger id="category-status" className="h-10 w-full border-input bg-white">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {ACTIVE_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status === "ACTIVE" ? "Active — visible to customers" : "Inactive — hidden from customers"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category-examples">Accepted waste examples</Label>
        <Textarea
          id="category-examples"
          rows={3}
          placeholder={"One item per line or comma separated\ne.g. Water bottles\nMilk jugs"}
          aria-invalid={Boolean(errors.acceptedWasteExamples)}
          className="border-input bg-white"
          {...register("acceptedWasteExamples")}
        />
        {errors.acceptedWasteExamples && <p className="text-sm text-error">{errors.acceptedWasteExamples.message}</p>}
        <p className="text-xs text-muted-foreground">Shown on the public waste categories page to help customers sort correctly.</p>
      </div>

      <div className="space-y-1.5">
        {category?.imageUrl && !image && (
          <div className="mb-3">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Current image</p>
            <div className="h-32 w-full overflow-hidden rounded-xl border border-border">
              <RemoteImage
                src={category.imageUrl}
                alt={`Current image for ${category.name}`}
                className="h-full w-full"
              />
            </div>
          </div>
        )}
        <ImageUpload
          purpose="CATEGORY_IMAGE"
          label={category ? "Replace category image (optional)" : "Category image"}
          description="JPEG, PNG or WebP · up to 5 MB · required"
          value={image}
          disabled={isSubmitting}
          onUploadingChange={setImageUploading}
          onChange={(asset) => {
            setImage(asset);
            setImageError(null);
          }}
        />
        {imageError && (
          <p role="alert" className="text-sm text-error">
            {imageError}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="border-border bg-white text-forest"
          onClick={onClose}
          disabled={isSubmitting || imageUploading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || imageUploading}
          className="bg-forest text-limestone hover:bg-[#1e4a3f]"
        >
          {(isSubmitting || imageUploading) && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {imageUploading
            ? "Uploading image…"
            : isSubmitting
              ? "Saving…"
              : editing
                ? "Save changes"
                : "Create category"}
        </Button>
      </div>
    </form>
  );
}

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ActiveStatus | typeof ALL>(ALL);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("createdAt:desc");
  const [dialog, setDialog] = useState<{ open: boolean; category: AdminCategory | null }>({ open: false, category: null });
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { sortBy, sortOrder } = parseSortValue(sort, "createdAt");

  const query = useQuery({
    queryKey: ["admin", "categories", { page, search, status, sort }],
    queryFn: () =>
      listAdminCategories({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status === ALL ? undefined : status,
        sortBy,
        sortOrder,
      }),
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "category"] }),
      queryClient.invalidateQueries({ queryKey: ["public", "categories"] }),
      queryClient.invalidateQueries({ queryKey: ["public", "category"] }),
    ]);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCategory(deleteTarget.id);
      toast.success(`Category “${deleteTarget.name}” deleted`);
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the category."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Waste categories"
        description="Publish the recyclable waste categories customers can request, with per-kg pricing and accepted examples."
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setDialog({ open: true, category: null });
            }}
            className="bg-forest text-limestone hover:bg-[#1e4a3f]"
          >
            <Plus className="size-4" aria-hidden="true" />
            New category
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="admin-categories-search" className="sr-only">
            Search categories
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="admin-categories-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search categories…"
            className="h-10 border-input bg-white pl-9"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:w-44">
            <label htmlFor="admin-categories-status" className="sr-only">
              Filter by status
            </label>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as ActiveStatus | typeof ALL);
                setPage(1);
              }}
            >
              <SelectTrigger id="admin-categories-status" className="h-10 w-full border-input bg-white">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value={ALL}>All statuses</SelectItem>
                {ACTIVE_STATUSES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option === "ACTIVE" ? "Active" : "Inactive"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SortSelect
            id="admin-categories-sort"
            label="Sort categories"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="sm:w-60"
          />
        </div>
      </div>

      {query.isPending ? (
        <LoadingBlock rows={5} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Categories could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<Tags className="size-5" />}
          title={search || status !== ALL ? "No categories match these filters" : "No categories yet"}
          description={
            search || status !== ALL
              ? "Try clearing the search or choosing a different status."
              : "Create your first waste category so customers can request pickups."
          }
          action={
            search || status !== ALL ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setStatus(ALL);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                type="button"
                className="bg-forest text-limestone hover:bg-[#1e4a3f]"
                onClick={() => {
                  setEditingCategory(null);
                  setDialog({ open: true, category: null });
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                New category
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Price per kg</TableHead>
                  <TableHead>Examples</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="size-11 shrink-0 overflow-hidden rounded-lg border border-border">
                          <RemoteImage
                            src={category.imageUrl}
                            alt={`${category.name} category image`}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-heading text-sm font-semibold text-forest">{category.name}</p>
                          <p className="line-clamp-2 max-w-xs text-xs text-muted-foreground">{category.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-carbon">{formatMoney(category.pricePerKg)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {category.acceptedWasteExamples.length > 0
                        ? `${category.acceptedWasteExamples.length} listed`
                        : "None listed"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="active" status={category.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDateTime(category.updatedAt)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-border bg-white text-forest"
                          onClick={() => {
                            setEditingCategory(category);
                            setDialog({ open: true, category });
                          }}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-error hover:bg-error-soft hover:text-error"
                          onClick={() => setDeleteTarget(category)}
                          aria-label={`Delete ${category.name}`}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Categories pagination" />
        </>
      )}

      <Dialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) setDialog({ open: false, category: null });
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">
              {editingCategory ? `Edit “${editingCategory.name}”` : "New waste category"}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? "Changes apply to new requests. Existing requests keep the category name and price saved when they were submitted."
                : "Active categories appear on the public site and can be selected in pickup requests."}
            </DialogDescription>
          </DialogHeader>
          {dialog.open && (
            <CategoryFormDialog
              key={editingCategory?.id ?? "new"}
              category={editingCategory}
              onClose={() => setDialog({ open: false, category: null })}
              onSaved={refresh}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : "Delete category?"}
        description="Categories that are referenced by existing requests cannot be deleted — set them to INACTIVE instead so they are hidden from new requests."
        confirmLabel={deleting ? "Deleting…" : "Delete category"}
        destructive
        pending={deleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
