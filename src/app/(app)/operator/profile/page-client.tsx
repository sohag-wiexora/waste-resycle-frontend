"use client";

import { PageHeader } from "@/components/shared/page-header";
import { AccountProfile } from "@/components/profile/account-profile";

export default function OperatorProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Review your operator account and manage your password."
      />
      <AccountProfile role="OPERATOR" />
    </>
  );
}
