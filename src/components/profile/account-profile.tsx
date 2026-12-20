"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { SectionCard } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { useAuth } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/nav";
import { initials } from "@/lib/utils";
import type { Role } from "@/types/api";

export function AccountProfile({ role }: { role: Role }) {
  const { user, refresh } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  if (!user) return null;
  const mustChange = role === "OPERATOR" && user.mustChangePassword;

  const handlePasswordChanged = async () => {
    await refresh();
    await queryClient.invalidateQueries();
    if (role === "OPERATOR") {
      router.replace("/operator/dashboard");
    }
  };

  return (
    <div className="space-y-6">
      {mustChange && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#efd9a8] bg-warning-soft p-4 text-sm text-warning"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Password change required before you can continue</p>
            <p className="mt-1 text-carbon/80">
              Your account was created with a temporary password. Choose a new password below to unlock your operator
              workspace. Business pages remain locked until the change is complete.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionCard title="Account" description="Your LOOPWISE account details.">
          <div className="flex items-center gap-4">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={`Profile photo of ${user.name}`}
                className="size-16 rounded-2xl border border-border object-cover"
              />
            ) : (
              <span
                className="flex size-16 items-center justify-center rounded-2xl bg-forest font-heading text-xl font-bold text-lime"
                aria-hidden="true"
              >
                {initials(user.name)}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-heading text-lg font-semibold text-forest">{user.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                <BadgeCheck className="size-4 text-forest" aria-hidden="true" />
                {ROLE_LABELS[role]}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-xl bg-limestone/60 px-3.5 py-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Email address</dt>
                <dd className="break-all font-medium text-carbon">{user.email}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-limestone/60 px-3.5 py-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <dt className="text-xs text-muted-foreground">Phone number</dt>
                <dd className="font-medium text-carbon">{user.phone ?? "Not provided"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-limestone/60 px-3.5 py-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <dt className="text-xs text-muted-foreground">Account status</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge kind="active" status={user.isActive ? "ACTIVE" : "INACTIVE"} />
                  {mustChange && <span className="text-xs font-medium text-warning">Password change required</span>}
                </dd>
              </div>
            </div>
          </dl>

          <p className="mt-5 rounded-xl border border-border bg-white px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mr-1.5 inline size-3.5 text-forest" aria-hidden="true" />
            Name, phone number, email and role for {ROLE_LABELS[role].toLowerCase()} accounts are managed by a LOOPWISE
            administrator. Contact an administrator if any of these details need to change.
          </p>
        </SectionCard>

        <SectionCard
          title={mustChange ? "Set a new password" : "Change password"}
          description={
            mustChange
              ? "Replace your temporary password with a private one only you know."
              : "Update the password you use to sign in to LOOPWISE."
          }
        >
          <ChangePasswordForm
            onSuccess={handlePasswordChanged}
            submitLabel={mustChange ? "Set password & continue" : "Change password"}
          />
        </SectionCard>
      </div>
    </div>
  );
}
