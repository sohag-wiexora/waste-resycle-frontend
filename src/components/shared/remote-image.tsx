"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Plain <img> for backend/uploader-provided image URLs (Cloudinary or admin
 * supplied). Avoids Next Image remote-pattern failures for arbitrary hosts and
 * shows a branded fallback if the remote asset is missing, blocked or broken.
 */
export function RemoteImage({
  src,
  alt,
  className,
  fallbackLabel = "Image unavailable",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} (${fallbackLabel})`}
        className={cn(
          "flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#dfe8d0] via-limestone to-[#cfe0d6] px-3 text-center",
          className,
        )}
      >
        <ImageOff className="size-4 text-forest/55" aria-hidden="true" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-forest/75">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cn("bg-limestone object-cover", className)}
    />
  );
}
