"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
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
import { createAdminArea, deleteAdminArea, listAdminAreas, updateAdminArea } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateTime } from "@/lib/format";
import { areaSchema, type AreaFormValues } from "@/lib/validation";
import { ACTIVE_STATUSES, type ActiveStatus, type AdminArea } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest created first" },
  { value: "createdAt:asc", label: "Oldest created first" },
  { value: "areaName:asc", label: "Area name (A–Z)" },
  { value: "areaName:desc", label: "Area name (Z–A)" },
  { value: "cityOrDistrict:asc", label: "City / district (A–Z)" },
  { value: "status:asc", label: "Status (A–Z)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

function AreaFormDialog({
  area,
  onClose,
  onSaved,
}: {
  area: AdminArea | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AreaFormValues>({
    resolver: zodResolver(areaSchema),
    defaultValues: area
      ? {
          areaName: area.areaName,
          cityOrDistrict: area.cityOrDistrict,
          description: area.description,
          status: area.status,
        }
      : { areaName: "", cityOrDistrict: "", description: "", status: "ACTIVE" },
  });

  const submit = async (values: AreaFormValues) => {
    setFormError(null);
    const body = {
      areaName: values.areaName.trim(),
      cityOrDistrict: values.cityOrDistrict.trim(),
      description: values.description.trim(),
      status: values.status,
    };
    try {
      if (area) {
        const result = await updateAdminArea(area.id, body);
        toast.success(`Area “${result.area.areaName}” updated`);
      } else {
        const result = await createAdminArea(body);
        toast.success(`Area “${result.area.areaName}” created`);
      }
      await onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(error, "Could not save the service area.");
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="area-name">Area name</Label>
          <Input
            id="area-name"
            placeholder="e.g. Dhanmondi"
            aria-invalid={Boolean(errors.areaName)}
            className="h-10 border-input bg-white"
            {...register("areaName")}
          />
          {errors.areaName && <p className="text-sm text-error">{errors.areaName.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="area-city">City or district</Label>
          <Input
            id="area-city"
            placeholder="e.g. Dhaka"
            aria-invalid={Boolean(errors.cityOrDistrict)}
            className="h-10 border-input bg-white"
            {...register("cityOrDistrict")}
          />
          {errors.cityOrDistrict && <p className="text-sm text-error">{errors.cityOrDistrict.message}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="area-description">Description</Label>
        <Textarea
          id="area-description"
          rows={3}
          placeholder="Neighbourhoods, landmarks or coverage notes for this area"
          aria-invalid={Boolean(errors.description)}
          className="border-input bg-white"
          {...register("description")}
        />
        {errors.description && <p className="text-sm text-error">{errors.description.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="area-status">Status</Label>
        <Select value={watch("status")} onValueChange={(value) => setValue("status", value as ActiveStatus)}>
          <SelectTrigger id="area-status" className="h-10 w-full border-input bg-white">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent className="bg-white">
            {ACTIVE_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {status === "ACTIVE" ? "Active — selectable in pickup requests" : "Inactive — hidden from customers"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="border-border bg-white text-forest" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving…" : area ? "Save changes" : "Create area"}
        </Button>
      </div>
    </form>
  );
}

export default function AdminAreasPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ActiveStatus | typeof ALL>(ALL);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("createdAt:desc");
  const [editingArea, setEditingArea] = useState<AdminArea | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminArea | null>(null);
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
    queryKey: ["admin", "areas", { page, search, status, sort }],
    queryFn: () =>
      listAdminAreas({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status === ALL ? undefined : status,
        sortBy,
        sortOrder,
      }),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "areas"] });
    await queryClient.invalidateQueries({ queryKey: ["public", "areas"] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminArea(deleteTarget.id);
      toast.success(`Area “${deleteTarget.areaName}” deleted`);
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the service area."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Coverage"
        title="Service areas"
        description="Control which neighbourhoods customers can choose when requesting a pickup. Only active areas are offered."
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditingArea(null);
              setDialogOpen(true);
            }}
            className="bg-forest text-limestone hover:bg-[#1e4a3f]"
          >
            <Plus className="size-4" aria-hidden="true" />
            New service area
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="admin-areas-search" className="sr-only">
            Search service areas
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="admin-areas-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search areas or cities…"
            className="h-10 border-input bg-white pl-9"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:w-44">
            <label htmlFor="admin-areas-status" className="sr-only">
              Filter by status
            </label>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as ActiveStatus | typeof ALL);
                setPage(1);
              }}
            >
              <SelectTrigger id="admin-areas-status" className="h-10 w-full border-input bg-white">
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
            id="admin-areas-sort"
            label="Sort service areas"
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
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Service areas could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-5" />}
          title={search || status !== ALL ? "No areas match these filters" : "No service areas yet"}
          description={
            search || status !== ALL
              ? "Try clearing the search or choosing a different status."
              : "Create your first active service area so customers can submit pickup requests."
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
                  setEditingArea(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                New service area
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
                  <TableHead>Area</TableHead>
                  <TableHead>City / district</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((area) => (
                  <TableRow key={area.id}>
                    <TableCell className="font-heading text-sm font-semibold text-forest">{area.areaName}</TableCell>
                    <TableCell className="text-sm text-carbon">{area.cityOrDistrict}</TableCell>
                    <TableCell className="max-w-xs text-xs text-muted-foreground">
                      <span className="line-clamp-2">{area.description}</span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="active" status={area.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDateTime(area.updatedAt)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-border bg-white text-forest"
                          onClick={() => {
                            setEditingArea(area);
                            setDialogOpen(true);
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
                          onClick={() => setDeleteTarget(area)}
                          aria-label={`Delete ${area.areaName}`}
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
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Service areas pagination" />
        </>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingArea(null);
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">
              {editingArea ? `Edit “${editingArea.areaName}”` : "New service area"}
            </DialogTitle>
            <DialogDescription>
              Active areas appear to customers when requesting a pickup. Inactive areas stay on existing requests but
              cannot be selected for new ones.
            </DialogDescription>
          </DialogHeader>
          {dialogOpen && (
            <AreaFormDialog
              key={editingArea?.id ?? "new"}
              area={editingArea}
              onClose={() => {
                setDialogOpen(false);
                setEditingArea(null);
              }}
              onSaved={refresh}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget ? `Delete “${deleteTarget.areaName}”?` : "Delete service area?"}
        description="Areas referenced by existing requests cannot be deleted — set them to INACTIVE instead so they are hidden from new pickup requests."
        confirmLabel={deleting ? "Deleting…" : "Delete area"}
        destructive
        pending={deleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
