"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMe } from "@/lib/api";
import { authApi } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth/session";
import { roleHomePath } from "@/lib/nav";
import { registerSchema, type RegisterValues } from "@/lib/validation";

export function RegisterForm() {
  const router = useRouter();
  const { user, status, refresh } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (status === "active" && user) {
      router.replace(roleHomePath(user.role));
    }
  }, [status, user, router]);

  const onSubmit = async (values: RegisterValues) => {
    setFormError(null);
    const email = values.email.trim().toLowerCase();
    try {
      const result = await authApi.signUpEmail({
        name: values.name.trim(),
        email,
        password: values.password,
        phone: values.phone.trim(),
      });
      if (result?.error) {
        const message = result.error.message || "Unable to create your account.";
        setFormError(
          /exist/i.test(message)
            ? "An account with this email already exists. Try signing in instead."
            : message,
        );
        return;
      }

      // Ensure we have a session and token even if sign-up did not auto sign in.
      try {
        await getMe();
      } catch {
        const signIn = await authApi.signInEmail(email, values.password);
        if (signIn?.error) {
          setFormError("Account created, but automatic sign-in failed. Please sign in manually.");
          return;
        }
      }
      await refresh();
      toast.success("Account created — welcome to LOOPWISE!");
      router.replace("/dashboard");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to create your account. Please try again.");
    }
  };

  return (
    <AuthShell
      title="Create your customer account"
      subtitle="Request doorstep pickups, track collection and pay securely."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Sign in
          </Link>
        </p>
      }
    >
      {formError && (
        <Alert variant="destructive" role="alert" className="mb-5 border-error/30 bg-error-soft text-error">
          <AlertTitle>Registration failed</AlertTitle>
          <AlertDescription className="text-error/90">{formError}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="register-name">Full name</Label>
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="e.g. Ayesha Rahman"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            className="h-10 border-input bg-white"
            {...register("name")}
          />
          {errors.name && (
            <p id="register-name-error" className="text-sm text-error">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email address</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              className="h-10 border-input bg-white"
              {...register("email")}
            />
            {errors.email && (
              <p id="register-email-error" className="text-sm text-error">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-phone">Phone number</Label>
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "register-phone-error" : undefined}
              className="h-10 border-input bg-white"
              {...register("phone")}
            />
            {errors.phone && (
              <p id="register-phone-error" className="text-sm text-error">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "register-password-error" : "register-password-hint"}
              className="h-10 border-input bg-white pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          {errors.password ? (
            <p id="register-password-error" className="text-sm text-error">
              {errors.password.message}
            </p>
          ) : (
            <p id="register-password-hint" className="text-xs text-muted-foreground">
              Use 8–128 characters.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-confirm">Confirm password</Label>
          <Input
            id="register-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "register-confirm-error" : undefined}
            className="h-10 border-input bg-white"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p id="register-confirm-error" className="text-sm text-error">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting} className="h-10 w-full bg-forest text-base text-limestone hover:bg-[#1e4a3f]">
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <UserPlus className="size-4" aria-hidden="true" />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="font-medium text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Terms of service
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="font-medium text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Privacy policy
        </Link>
        . New registrations are always customer accounts.
      </p>
    </AuthShell>
  );
}
