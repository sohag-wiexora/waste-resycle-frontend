"use client";

import { ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SortOption {
  value: string;
  label: string;
}

/**
 * Reusable server-side sort control used on list pages. Values are opaque
 * strings (for example `"createdAt:desc"`) parsed by the owning page into the
 * backend's whitelisted `sortBy` / `sortOrder` query parameters.
 */
export function SortSelect({
  id,
  label,
  value,
  onChange,
  options,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SortOption[];
  className?: string;
}) {
  return (
    <div className={cn("relative w-full sm:w-60", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <ArrowUpDown
        className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-10 w-full border-input bg-white pl-9">
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent className="bg-white">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Parses a `"field:order"` sort value produced by {@link SortSelect}. */
export function parseSortValue<T extends string>(value: string, fallbackField: T): { sortBy: T; sortOrder: "asc" | "desc" } {
  const [field, order] = value.split(":");
  return {
    sortBy: (field || fallbackField) as T,
    sortOrder: order === "asc" ? "asc" : "desc",
  };
}
