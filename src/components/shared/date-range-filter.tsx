"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Date-only range filter mapped to the backend's `startDate` / `endDate`
 * query parameters (YYYY-MM-DD). Both bounds are inclusive and the server
 * rejects ranges where startDate is after endDate.
 */
export function DateRangeFilter({
  idPrefix,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  label = "Date range",
  className,
}: {
  idPrefix: string;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:w-80", className)} role="group" aria-label={label}>
      <div>
        <label
          htmlFor={`${idPrefix}-start`}
          className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          From
        </label>
        <Input
          id={`${idPrefix}-start`}
          type="date"
          value={startDate}
          max={endDate || undefined}
          onChange={(event) => onStartDateChange(event.target.value)}
          className="h-10 border-input bg-white"
        />
      </div>
      <div>
        <label
          htmlFor={`${idPrefix}-end`}
          className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          To
        </label>
        <Input
          id={`${idPrefix}-end`}
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(event) => onEndDateChange(event.target.value)}
          className="h-10 border-input bg-white"
        />
      </div>
    </div>
  );
}
