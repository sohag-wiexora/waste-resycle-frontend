"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { RemoteImage } from "@/components/shared/remote-image";
import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { cn } from "@/lib/utils";
import type { UploadPurpose, UploadedAsset } from "@/types/api";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export function ImageUpload({
  purpose,
  requestId,
  value,
  onChange,
  label = "Upload image",
  description = "JPEG, PNG or WebP · up to 5 MB",
  disabled = false,
  onUploadingChange,
  showApplyHint = true,
}: {
  purpose: UploadPurpose;
  requestId?: string;
  value: UploadedAsset | null;
  onChange: (asset: UploadedAsset | null) => void;
  label?: string;
  description?: string;
  /** Blocks picking/removing while the surrounding form is submitting. */
  disabled?: boolean;
  /** Lets the parent disable Save while an upload is still in flight. */
  onUploadingChange?: (uploading: boolean) => void;
  /** Shows a reminder that the uploaded asset is applied when the form saves. */
  showApplyHint?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputId = `upload-${purpose}-${requestId ?? "new"}`;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Only JPEG, PNG and WebP images are supported.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 5 MB or smaller.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setUploading(true);
    setProgress(0);
    onUploadingChange?.(true);
    try {
      const result = await uploadImage(file, purpose, requestId, (percent) => setProgress(percent));
      onChange(result.upload);
      setProgress(100);
      toast.success("Image uploaded");
    } catch (err) {
      const message = getErrorMessage(err, "Image upload failed");
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-carbon">
          {label}
        </p>
        {value && !uploading && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="text-muted-foreground hover:text-error"
            aria-label="Remove uploaded image"
          >
            <X className="size-3.5" aria-hidden="true" />
            Remove
          </Button>
        )}
      </div>
      {value && !uploading ? (
        <div className="space-y-1.5">
          <div className="relative h-40 w-full overflow-hidden rounded-xl border border-border bg-limestone">
            <RemoteImage
              src={value.url}
              alt={`Uploaded image: ${value.originalName}`}
              className="h-full w-full"
            />
          </div>
          {showApplyHint && (
            <p className="text-xs text-success">
              Image uploaded{value.originalName ? ` (${value.originalName})` : ""}. Save your changes to apply it.
            </p>
          )}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          aria-disabled={disabled || uploading}
          aria-busy={uploading}
          className={cn(
            "flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#b9c2b8] bg-limestone/60 px-4 py-6 text-center transition-colors hover:border-forest hover:bg-limestone focus-within:ring-3 focus-within:ring-ring/50",
            (disabled || uploading) && "cursor-not-allowed opacity-80",
            !disabled && !uploading && "cursor-pointer",
          )}
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin text-forest" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-5 text-forest" aria-hidden="true" />
          )}
          <span className="text-sm font-medium text-forest" role={uploading ? "status" : undefined} aria-live={uploading ? "polite" : undefined}>
            {uploading ? `Uploading… ${progress}%` : value ? "Choose a replacement image" : "Choose an image"}
          </span>
          {uploading ? (
            <div
              role="progressbar"
              aria-label="Image upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-1 h-1.5 w-full max-w-56 overflow-hidden rounded-full bg-forest/15"
            >
              <div
                className="h-full rounded-full bg-forest transition-[width] duration-150"
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">{description}</span>
          )}
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            disabled={disabled || uploading}
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
