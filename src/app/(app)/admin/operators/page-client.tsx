"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, KeyRound, Loader2, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  createAdminOperator,
  deleteAdminOperator,
  getAdminOperator,
  listAdminOperators,
  updateAdminOperator,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { formatDateOnly, formatMoney, formatWeight } from "@/lib/format";
import {
  operatorCreateSchema,
  operatorUpdateSchema,
  type OperatorCreateValues,
  type OperatorUpdateValues,
} from "@/lib/validation";
import type { PublicUser } from "@/types/api";

const PAGE_SIZE = 10;
const ALL = "ALL";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest operators first" },
  { value: "createdAt:asc", label: "Oldest operators first" },
  { value: "name:asc", label: "Name (A–Z)" },
  { value: "name:desc", label: "Name (Z–A)" },
  { value: "email:asc", label: "Email (A–Z)" },
  { value: "updatedAt:desc", label: "Recently updated first" },
];

function CreateOperatorDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => Promise<void> }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OperatorCreateValues>({
    resolver: zodResolver(operatorCreateSchema),
    defaultValues: { name: "", email: "", phone: "", temporaryPassword: "" },
  });

  const submit = async (values: OperatorCreateValues) => {
    setFormError(null);
    try {
      const result = await createAdminOperator({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        temporaryPassword: values.temporaryPassword,
      });
      toast.success(`Operator account created for ${result.operator.email}. They must change the temporary password at first sign-in.`);
      await onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(error, "Could not create the operator account.");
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
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="operator-name">Full name</Label>
          <Input
            id="operator-name"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            className="h-10 border-input bg-white"
            {...register("name")}
          />
          {errors.name && <p className="text-sm text-error">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="operator-email">Email address</Label>
          <Input
            id="operator-email"
            type="email"
            autoComplete="off"
            aria-invalid={Boolean(errors.email)}
            className="h-10 border-input bg-white"
            {...register("email")}
          />
          {errors.email && <p className="text-sm text-error">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="operator-phone">Phone number</Label>
          <Input
            id="operator-phone"
            type="tel"
            autoComplete="off"
            aria-invalid={Boolean(errors.phone)}
            className="h-10 border-input bg-white"
            {...register("phone")}
          />
          {errors.phone && <p className="text-sm text-error">{errors.phone.message}</p>}
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="operator-temp-password">Temporary password</Label>
          <Input
            id="operator-temp-password"
            type="text"
            autoComplete="off"
            placeholder="At least 8 characters with a letter and a number"
            aria-invalid={Boolean(errors.temporaryPassword)}
            className="h-10 border-input bg-white font-mono"
            {...register("temporaryPassword")}
          />
          {errors.temporaryPassword ? (
            <p className="text-sm text-error">{errors.temporaryPassword.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Share this securely with the operator. They are required to change it before using the operator workspace.
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="border-border bg-white text-forest" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Creating…" : "Create operator account"}
        </Button>
      </div>
    </form>
  );
}

function EditOperatorDialog({
  operator,
  onClose,
  onSaved,
}: {
  operator: PublicUser;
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
  } = useForm<OperatorUpdateValues>({
    resolver: zodResolver(operatorUpdateSchema),
    defaultValues: { name: operator.name, phone: operator.phone ?? "", isActive: operator.isActive },
  });

  const submit = async (values: OperatorUpdateValues) => {
    setFormError(null);
    try {
      await updateAdminOperator(operator.id, {
        name: values.name.trim(),
        phone: values.phone.trim(),
        isActive: values.isActive,
      });
      toast.success(`Operator “${values.name.trim()}” updated`);
      await onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(error, "Could not update the operator account.");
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
      <div className="rounded-xl bg-limestone/70 px-3.5 py-2.5 text-sm">
        <p className="text-xs text-muted-foreground">Email address</p>
        <p className="break-all font-medium text-carbon">{operator.email}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-operator-name">Full name</Label>
          <Input
            id="edit-operator-name"
            aria-invalid={Boolean(errors.name)}
            className="h-10 border-input bg-white"
            {...register("name")}
          />
          {errors.name && <p className="text-sm text-error">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-operator-phone">Phone number</Label>
          <Input
            id="edit-operator-phone"
            type="tel"
            aria-invalid={Boolean(errors.phone)}
            className="h-10 border-input bg-white"
            {...register("phone")}
          />
          {errors.phone && <p className="text-sm text-error">{errors.phone.message}</p>}
        </div>
      </div>
      <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-white p-4">
        <div>
          <Label htmlFor="edit-operator-active">Account active</Label>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Inactive operators cannot sign in or be assigned new requests. Existing assignments are kept for history.
          </p>
        </div>
        <Switch
          id="edit-operator-active"
          checked={watch("isActive")}
          onCheckedChange={(checked) => setValue("isActive", checked, { shouldDirty: true })}
        />
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="border-border bg-white text-forest" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function OperatorDetailDialog({ operatorId, onClose }: { operatorId: string | null; onClose: () => void }) {
  const query = useQuery({
    queryKey: ["admin", "operator", operatorId],
    queryFn: () => getAdminOperator(operatorId as string),
    enabled: Boolean(operatorId),
  });
  return (
    <Dialog open={Boolean(operatorId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-forest">Operator details</DialogTitle>
          <DialogDescription>Account information, assignment statistics and recent assigned requests.</DialogDescription>
        </DialogHeader>
        {query.isPending ? (
          <div className="space-y-3 py-4" role="status" aria-label="Loading operator details">
            <div className="h-5 w-1/2 animate-pulse rounded bg-limestone" />
            <div className="h-16 w-full animate-pulse rounded bg-limestone" />
            <div className="h-24 w-full animate-pulse rounded bg-limestone" />
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Operator details unavailable" />
        ) : (
          (() => {
            const { operator, statistics, recentAssignedRequests } = query.data;
            return (
              <div className="space-y-5">
                <div className="rounded-xl bg-limestone/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-heading text-lg font-semibold text-forest">{operator.name}</p>
                      <p className="text-sm text-muted-foreground">{operator.email}</p>
                      <p className="text-sm text-muted-foreground">{operator.phone ?? "No phone"}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge kind="active" status={operator.isActive ? "ACTIVE" : "INACTIVE"} />
                      {operator.mustChangePassword && (
                        <span className="inline-flex items-center gap-1 text-xs text-warning">
                          <KeyRound className="size-3.5" aria-hidden="true" />
                          Temporary password not changed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <dl className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-border bg-white p-3">
                    <dt className="text-xs text-muted-foreground">Assigned</dt>
                    <dd className="mt-1 font-heading text-xl font-bold text-forest">{statistics.totalAssignedRequests}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-white p-3">
                    <dt className="text-xs text-muted-foreground">Collected</dt>
                    <dd className="mt-1 font-heading text-xl font-bold text-forest">{statistics.collectedRequests}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-white p-3">
                    <dt className="text-xs text-muted-foreground">Completed</dt>
                    <dd className="mt-1 font-heading text-xl font-bold text-forest">{statistics.completedRequests}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-white p-3">
                    <dt className="text-xs text-muted-foreground">Weight collected</dt>
                    <dd className="mt-1 font-heading text-lg font-bold text-forest">
                      {formatWeight(statistics.totalCollectedWeightGrams)}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h3 className="font-heading text-sm font-semibold text-forest">Recent assigned requests</h3>
                  {recentAssignedRequests.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
                      No requests have been assigned to this operator yet.
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-white">
                      {recentAssignedRequests.map((request) => (
                        <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                          <div>
                            <Link
                              href={`/admin/requests/${request.id}`}
                              onClick={onClose}
                              className="font-mono text-xs font-semibold text-forest underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {request.requestNumber}
                            </Link>
                            <p className="text-[11px] text-muted-foreground">
                              {formatDateOnly(request.createdAt)} ·{" "}
                              {request.finalFee === null
                                ? `${formatMoney(request.estimatedFee)} est.`
                                : formatMoney(request.finalFee)}
                            </p>
                          </div>
                          <StatusBadge kind="request" status={request.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })()
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AdminOperatorsPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<typeof ALL | "true" | "false">(ALL);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("createdAt:desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PublicUser | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicUser | null>(null);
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
    queryKey: ["admin", "operators", { page, search, activeFilter, sort }],
    queryFn: () =>
      listAdminOperators({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        isActive: activeFilter === ALL ? undefined : activeFilter === "true",
        sortBy,
        sortOrder,
      }),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "operator"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminOperator(deleteTarget.id);
      toast.success(`Operator “${deleteTarget.name}” deleted`);
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the operator account."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Team"
        title="Field operators"
        description="Create and manage operator accounts. Operators only see requests that administrators assign to them."
        actions={
          <Button type="button" onClick={() => setCreateOpen(true)} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Plus className="size-4" aria-hidden="true" />
            New operator
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="admin-operators-search" className="sr-only">
            Search operators
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="admin-operators-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name, email or phone…"
            className="h-10 border-input bg-white pl-9"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:w-44">
            <label htmlFor="admin-operators-active" className="sr-only">
              Filter by account status
            </label>
            <Select
              value={activeFilter}
              onValueChange={(value) => {
                setActiveFilter(value as typeof ALL | "true" | "false");
                setPage(1);
              }}
            >
              <SelectTrigger id="admin-operators-active" className="h-10 w-full border-input bg-white">
                <SelectValue placeholder="All operators" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value={ALL}>All operators</SelectItem>
                <SelectItem value="true">Active only</SelectItem>
                <SelectItem value="false">Inactive only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <SortSelect
            id="admin-operators-sort"
            label="Sort operators"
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
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Operators could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title={search || activeFilter !== ALL ? "No operators match these filters" : "No operator accounts yet"}
          description={
            search || activeFilter !== ALL
              ? "Try clearing the search or choosing a different account status."
              : "Create an operator account with a temporary password so an administrator can assign requests to them."
          }
          action={
            search || activeFilter !== ALL ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setActiveFilter(ALL);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button type="button" onClick={() => setCreateOpen(true)} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                <Plus className="size-4" aria-hidden="true" />
                New operator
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
                  <TableHead>Operator</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Password</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((operator) => (
                  <TableRow key={operator.id}>
                    <TableCell>
                      <p className="font-heading text-sm font-semibold text-forest">{operator.name}</p>
                      <p className="text-xs text-muted-foreground">{operator.email}</p>
                    </TableCell>
                    <TableCell className="text-sm text-carbon">{operator.phone ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge kind="active" status={operator.isActive ? "ACTIVE" : "INACTIVE"} />
                    </TableCell>
                    <TableCell>
                      {operator.mustChangePassword ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#efd9a8] bg-warning-soft px-2.5 py-0.5 text-[11px] font-medium text-warning">
                          <KeyRound className="size-3" aria-hidden="true" />
                          Temporary
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Changed</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-forest hover:bg-limestone"
                          onClick={() => setDetailId(operator.id)}
                          aria-label={`View ${operator.name}`}
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          View
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-border bg-white text-forest"
                          onClick={() => setEditTarget(operator)}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-error hover:bg-error-soft hover:text-error"
                          onClick={() => setDeleteTarget(operator)}
                          aria-label={`Delete ${operator.name}`}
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
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Operators pagination" />
        </>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">New operator account</DialogTitle>
            <DialogDescription>
              Creates an OPERATOR account with a temporary password. The operator must change it on first sign-in
              before business pages unlock.
            </DialogDescription>
          </DialogHeader>
          {createOpen && (
            <CreateOperatorDialog onClose={() => setCreateOpen(false)} onSaved={refresh} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">Edit operator</DialogTitle>
            <DialogDescription>Update the operator&apos;s contact details or deactivate the account.</DialogDescription>
          </DialogHeader>
          {editTarget && (
            <EditOperatorDialog
              key={editTarget.id}
              operator={editTarget}
              onClose={() => setEditTarget(null)}
              onSaved={refresh}
            />
          )}
        </DialogContent>
      </Dialog>

      <OperatorDetailDialog operatorId={detailId} onClose={() => setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget ? `Delete operator “${deleteTarget.name}”?` : "Delete operator?"}
        description="Operators with request history may not be deletable. If deletion is not allowed, edit the account and switch it to inactive instead."
        confirmLabel={deleting ? "Deleting…" : "Delete operator"}
        destructive
        pending={deleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
