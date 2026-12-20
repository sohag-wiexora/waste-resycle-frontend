"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing, CheckCheck, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { useAuth } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { NOTIFICATION_TYPE_LABELS } from "@/lib/status";
import { cn } from "@/lib/utils";
import { NOTIFICATION_TYPES, type NotificationItem, type NotificationType } from "@/types/api";

const PAGE_SIZE = 12;
const ALL = "ALL";

function requestHref(role: string | undefined, requestId: string): string {
  if (role === "ADMIN") return `/admin/requests/${requestId}`;
  if (role === "OPERATOR") return `/operator/requests/${requestId}`;
  return `/dashboard/requests/${requestId}`;
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<"all" | "unread">("all");
  const [type, setType] = useState<NotificationType | typeof ALL>(ALL);
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["notifications", "list", { scope, type, page }],
    queryFn: () =>
      listNotifications({
        page,
        limit: PAGE_SIZE,
        unreadOnly: scope === "unread" ? true : undefined,
        type: type === ALL ? undefined : type,
      }),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const readOne = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: async () => {
      await invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not mark the notification as read.")),
  });

  const readAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async (result) => {
      toast.success(result.updated > 0 ? `${result.updated} notification${result.updated === 1 ? "" : "s"} marked as read` : "You're all caught up");
      await invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not mark all notifications as read.")),
  });

  const unreadOnPage = (query.data?.items ?? []).filter((item) => !item.readAt).length;

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Updates about your pickup requests, schedules, payments and recycling."
        actions={
          <Button
            type="button"
            variant="outline"
            className="border-border bg-white text-forest"
            disabled={readAll.isPending || (query.data?.items.length ?? 0) === 0}
            onClick={() => readAll.mutate()}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            {readAll.isPending ? "Marking…" : "Mark all as read"}
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-border bg-limestone/60 p-1" role="group" aria-label="Filter by read state">
          {(["all", "unread"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={scope === option}
              onClick={() => {
                setScope(option);
                setPage(1);
              }}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === option ? "bg-forest text-limestone shadow-sm" : "text-carbon hover:bg-white",
              )}
            >
              {option === "all" ? "All" : "Unread"}
            </button>
          ))}
        </div>
        <div className="sm:w-64">
          <label htmlFor="notification-type" className="sr-only">
            Filter by notification type
          </label>
          <Select
            value={type}
            onValueChange={(value) => {
              setType(value as NotificationType | typeof ALL);
              setPage(1);
            }}
          >
            <SelectTrigger id="notification-type" className="h-10 w-full border-input bg-white">
              <SelectValue placeholder="All notification types" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value={ALL}>All notification types</SelectItem>
              {NOTIFICATION_TYPES.map((option) => (
                <SelectItem key={option} value={option}>
                  {NOTIFICATION_TYPE_LABELS[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isPending ? (
        <LoadingBlock rows={5} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Notifications could not be loaded" />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-5" />}
          title={
            page > 1 && query.data.meta.total > 0
              ? "This page is now empty"
              : scope === "unread"
                ? "No unread notifications"
                : type !== ALL
                  ? "No notifications of this type"
                  : "No notifications yet"
          }
          description={
            page > 1 && query.data.meta.total > 0
              ? "Notifications changed since you opened this page. Jump back to the first page to see the latest updates."
              : scope === "unread"
                ? "You're all caught up. Switch to “All” to review earlier updates."
                : "Updates about your pickup requests and payments will appear here."
          }
          action={
            page > 1 && query.data.meta.total > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => setPage(1)}
              >
                Go to first page
              </Button>
            ) : scope === "unread" || type !== ALL ? (
              <Button
                type="button"
                variant="outline"
                className="border-border bg-white text-forest"
                onClick={() => {
                  setScope("all");
                  setType(ALL);
                  setPage(1);
                }}
              >
                Show all notifications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
            {unreadOnPage} unread on this page · {query.data.meta.total} total
          </p>
          <ul className="space-y-3">
            {query.data.items.map((item: NotificationItem) => {
              const unread = !item.readAt;
              const href = item.requestId ? requestHref(user?.role, item.requestId) : null;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "rounded-2xl border p-4 sm:p-5",
                    unread ? "border-forest/25 bg-white shadow-[0_2px_10px_rgba(22,59,50,0.06)]" : "border-border bg-white/70",
                  )}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={cn(
                        "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                        unread ? "bg-forest text-lime" : "bg-limestone text-muted-foreground",
                      )}
                      aria-hidden="true"
                    >
                      {unread ? <BellRing className="size-4" /> : <Bell className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-sm font-semibold text-forest">{item.title}</h2>
                        {unread ? (
                          <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-forest">
                            Unread
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Read</span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-carbon">{item.message}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                        <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
                        <span className="font-mono text-[10px] uppercase tracking-wide">
                          {NOTIFICATION_TYPE_LABELS[item.type] ?? item.type.replace(/_/g, " ")}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {href && (
                            <Button asChild size="sm" variant="outline" className="h-7 border-border bg-white px-2.5 text-forest">
                              <Link href={href}>
                                Open request
                                <ChevronRight className="size-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          )}
                          {unread && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={readOne.isPending}
                              onClick={() => readOne.mutate(item.id)}
                              className="h-7 px-2.5 text-forest hover:bg-limestone"
                            >
                              Mark as read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination meta={query.data.meta} onPageChange={setPage} label="Notifications pagination" />
        </>
      )}
    </>
  );
}
