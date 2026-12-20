"use client";

import { AlertTriangle, Inbox, RefreshCw, WifiOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/http";
import { cn } from "@/lib/utils";

export function ErrorState({
  error,
  onRetry,
  title = "Could not load this data",
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  className?: string;
}) {
  const message = getErrorMessage(error);
  return (
    <Alert variant="destructive" className={cn("border-error/30 bg-error-soft text-error", className)}>
      <AlertTriangle className="size-4" aria-hidden="true" />
      <AlertTitle className="font-semibold">{title}</AlertTitle>
      <AlertDescription className="text-error/90">
        <p>{message}</p>
        {onRetry && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onRetry}
            className="mt-3 border-error/30 bg-white text-error hover:bg-error-soft"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function OfflineNotice({ error }: { error: unknown }) {
  const isNetwork = error instanceof Error && /reach the server|network/i.test(error.message);
  if (!isNetwork) return null;
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <WifiOff className="size-4" aria-hidden="true" />
      Backend API is unreachable — check that the Express server is running and configured.
    </p>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-white/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-limestone text-forest" aria-hidden="true">
        {icon ?? <Inbox className="size-5" />}
      </div>
      <h3 className="font-heading text-base font-semibold text-carbon">{title}</h3>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} role="status" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-xl border border-border bg-white p-4">
          <Skeleton className="mb-2 h-4 w-1/3 bg-[#e9e8df]" />
          <Skeleton className="h-3 w-2/3 bg-[#e9e8df]" />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading cards">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-border bg-white">
          <Skeleton className="h-44 w-full rounded-none bg-[#e9e8df]" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-1/2 bg-[#e9e8df]" />
            <Skeleton className="h-3 w-full bg-[#e9e8df]" />
            <Skeleton className="h-3 w-4/5 bg-[#e9e8df]" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function InlineNotice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
}) {
  const classes = {
    info: "border-[#c5dced] bg-info-soft text-info",
    success: "border-[#bfe0cd] bg-success-soft text-success",
    warning: "border-[#efd9a8] bg-warning-soft text-warning",
    error: "border-[#f0c4c0] bg-error-soft text-error",
  }[tone];
  return (
    <div role="status" className={cn("rounded-xl border px-4 py-3 text-sm", classes)}>
      {title && <p className="font-semibold">{title}</p>}
      <div className={cn(title && "mt-1")}>{children}</div>
    </div>
  );
}
