"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMe } from "@/lib/api";
import { ApiError, getErrorMessage } from "@/lib/api/http";
import { authApi } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { roleHomePath } from "@/lib/nav";
import { loginSchema, type LoginValues } from "@/lib/validation";
import type { Role } from "@/types/api";

const HIGHLIGHTS = [
  {
    label: "Customers",
    text: "Create an account, request pickups, pay securely and follow your recycling.",
  },
  {
    label: "Field operators",
    text: "Sign in with the temporary password from your administrator, then set your own.",
  },
  {
    label: "Administrators",
    text: "Manage categories, service areas, operators and every pickup request.",
  },
];

function safeNext(next: string | null, role: Role): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return roleHomePath(role);
  const allowed: Record<Role, string[]> = {
    CUSTOMER: ["/dashboard", "/payment", "/assistant", "/notifications"],
    OPERATOR: ["/operator", "/assistant", "/notifications"],
    ADMIN: ["/admin", "/assistant", "/notifications"],
  };
  return allowed[role].some((prefix) => next === prefix || next.startsWith(`${prefix}/`)) ? next : roleHomePath(role);
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status, refresh } = useAuth();
  const nextParam = searchParams.get("next");
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (status === "inactive") {
      router.replace("/access-denied?reason=inactive");
      return;
    }
    if (status === "active" && user) {
      if (user.role === "OPERATOR" && user.mustChangePassword) {
        router.replace("/operator/profile?changePassword=1");
        return;
      }
      router.replace(safeNext(nextParam, user.role));
    }
  }, [status, user, nextParam, router]);

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);
    try {
      const result = await authApi.signInEmail(values.email.trim().toLowerCase(), values.password);
      if (result?.error) {
        setFormError(result.error.message || "Unable to sign in. Check your email and password.");
        return;
      }
      await refresh();
      // The backend (`GET /api/auth/me`) is the only source of the role and account state.
      let meUser;
      try {
        meUser = (await getMe()).user;
      } catch (error) {
        if (error instanceof ApiError && error.code === "ACCOUNT_INACTIVE") {
          router.replace("/access-denied?reason=inactive");
          return;
        }
        setFormError(
          getErrorMessage(error, "You signed in, but your LOOPWISE profile could not be loaded. Please try again."),
        );
        return;
      }
      toast.success(`Welcome back, ${meUser.name.split(/\s+/)[0] || meUser.name}`);
      if (meUser.role === "OPERATOR" && meUser.mustChangePassword) {
        router.replace("/operator/profile?changePassword=1");
        return;
      }
      router.replace(safeNext(nextParam, meUser.role));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGooglePending(true);
    try {
      await authApi.signInSocial("google", "/auth/continue");
    } catch (error) {
      setGooglePending(false);
      setFormError(error instanceof Error ? error.message : "Google sign-in could not be started.");
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Use your LOOPWISE email and password. We verify your account with the server and open the right workspace automatically — no role selector needed."
      highlights={HIGHLIGHTS}
      footer={
        <div className="space-y-3">
          <p>
            New to LOOPWISE?{" "}
            <Link
              href="/register"
              className="rounded font-semibold text-forest underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create a customer account
            </Link>
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Operator accounts are created by a LOOPWISE administrator. If you received a temporary password, sign in here
            and you will be asked to change it before continuing. Administrator accounts are provisioned by the backend
            bootstrap process.
          </p>
        </div>
      }
    >
      {formError && (
        <Alert variant="destructive" role="alert" className="mb-5 border-error/30 bg-error-soft text-error">
          <AlertTitle>Sign-in failed</AlertTitle>
          <AlertDescription className="text-error/90">{formError}</AlertDescription>
        </Alert>
      )}
      {nextParam && (
        <p className="mb-4 rounded-lg border border-[#c5dced] bg-info-soft px-3 py-2 text-sm text-info">
          Sign in to continue to the page you requested.
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className="h-10 border-input bg-white"
            {...register("email")}
          />
          {errors.email && (
            <p id="login-email-error" className="text-sm text-error">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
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
          {errors.password && (
            <p id="login-password-error" className="text-sm text-error">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || googlePending}
          className="h-10 w-full bg-forest text-base text-limestone hover:bg-[#1e4a3f]"
        >
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogIn className="size-4" aria-hidden="true" />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      {env.googleAuthEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            or
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting || googlePending}
            onClick={() => void handleGoogle()}
            className="h-10 w-full border-border bg-white text-carbon hover:bg-limestone"
          >
            {googlePending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Continue with Google
          </Button>
        </>
      )}

      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-forest" aria-hidden="true" />
        <span>
          Your role and permissions come from the LOOPWISE backend after sign-in. Access tokens stay in memory only and
          are never stored in your browser.
        </span>
      </p>
    </AuthShell>
  );
}
