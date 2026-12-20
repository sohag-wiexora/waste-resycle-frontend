"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/lib/auth-client";
import { getErrorMessage } from "@/lib/api/http";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/validation";

export function ChangePasswordForm({
  onSuccess,
  submitLabel = "Change password",
}: {
  onSuccess?: () => void | Promise<void>;
  submitLabel?: string;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async (values: ChangePasswordValues) => {
    setFormError(null);
    try {
      const result = await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions: true,
      });
      if (result?.error) {
        setFormError(result.error.message || "Could not change your password.");
        return;
      }
      reset();
      toast.success("Password changed successfully");
      await onSuccess?.();
    } catch (error) {
      setFormError(getErrorMessage(error, "Could not change your password."));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
          {formError}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.currentPassword)}
          className="h-10 border-input bg-white"
          {...register("currentPassword")}
        />
        {errors.currentPassword && <p className="text-sm text-error">{errors.currentPassword.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.newPassword)}
            className="h-10 border-input bg-white"
            {...register("newPassword")}
          />
          {errors.newPassword ? (
            <p className="text-sm text-error">{errors.newPassword.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">8–128 characters. Choose something you don&apos;t reuse.</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-new-password">Confirm new password</Label>
          <Input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            className="h-10 border-input bg-white"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && <p className="text-sm text-error">{errors.confirmPassword.message}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSubmitting} className="bg-forest text-limestone hover:bg-[#1e4a3f]">
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="size-4" aria-hidden="true" />
          )}
          {isSubmitting ? "Updating password…" : submitLabel}
        </Button>
        <p className="text-xs text-muted-foreground">Other sessions are signed out when your password changes.</p>
      </div>
    </form>
  );
}
