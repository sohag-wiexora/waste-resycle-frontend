"use client";

import { PageHeader, SectionCard } from "@/components/shared/page-header";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { CustomerProfileForm } from "@/components/profile/customer-profile";
import { useAuth } from "@/lib/auth/session";

export default function CustomerProfilePage() {
  const { refresh } = useAuth();
  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Manage your personal details and keep your account secure."
      />
      <div className="space-y-6">
        <CustomerProfileForm />
        <SectionCard title="Change password" description="Update the password you use to sign in to LOOPWISE.">
          <ChangePasswordForm onSuccess={refresh} />
        </SectionCard>
      </div>
    </>
  );
}
