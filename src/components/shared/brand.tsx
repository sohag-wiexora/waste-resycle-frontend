import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  tone = "dark",
  withText = true,
}: {
  className?: string;
  tone?: "dark" | "light";
  withText?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          tone === "dark" ? "bg-forest text-limestone" : "bg-limestone text-forest",
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="size-6" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M18 33.5c0-8.6 6.3-15.5 15.2-15.5 4.6 0 8.3 1.7 10.8 4.4l-4.6 4.3c-1.6-1.6-3.6-2.5-6.2-2.5-4.6 0-7.9 3.7-7.9 8.7 0 5.1 3.4 8.8 8.2 8.8 2.4 0 4.5-.8 6-2.2v-4.3h-6.6v-5.5h13v12.6C43.2 46.6 38.7 49 33.4 49 24.4 49 18 42.4 18 33.5Z"
            fill="currentColor"
          />
          <path
            d="M44.5 17.5c3.4 3.1 5.5 7.4 5.5 12.4 0 2.4-.4 4.6-1.2 6.6l-5.4-2.3c.5-1.3.8-2.7.8-4.3 0-3.4-1.4-6.2-3.6-8.3l3.9-4.1Z"
            fill={tone === "dark" ? "#C7E36B" : "#163B32"}
          />
        </svg>
      </span>
      {withText && (
        <span
          className={cn(
            "font-heading text-lg font-extrabold tracking-tight",
            tone === "dark" ? "text-forest" : "text-limestone",
          )}
        >
          LOOP
          <span className={tone === "dark" ? "text-[#3E6B16]" : "text-lime"}>WISE</span>
        </span>
      )}
    </span>
  );
}
