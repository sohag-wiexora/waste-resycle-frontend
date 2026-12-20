import { cn } from "@/lib/utils";
import { getStatusMeta, TONE_CLASSES, type StatusKind } from "@/lib/status";

export function StatusBadge({
  kind,
  status,
  className,
}: {
  kind: StatusKind;
  status: string | null | undefined;
  className?: string;
}) {
  if (!status) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide",
          TONE_CLASSES.neutral,
          className,
        )}
      >
        —
      </span>
    );
  }
  const meta = getStatusMeta(kind, status);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide",
        TONE_CLASSES[meta.tone],
        className,
      )}
    >
      {meta.label}
    </span>
  );
}
