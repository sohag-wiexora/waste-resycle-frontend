"use client";

import { PageHeader } from "@/components/shared/page-header";
import { AccountProfile } from "@/components/profile/account-profile";

export default function AdminProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Review your administrator account and manage your password."
      />
      <AccountProfile role="ADMIN" />
    </>
  );
}
