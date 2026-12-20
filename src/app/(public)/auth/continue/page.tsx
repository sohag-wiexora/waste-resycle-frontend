"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FullPageLoader } from "@/lib/auth/guard";
import { useAuth } from "@/lib/auth/session";
import { roleHomePath } from "@/lib/nav";

export default function AuthContinuePage() {
  const { user, status, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (status === "active" && user) {
      if (user.role === "OPERATOR" && user.mustChangePassword) {
        router.replace("/operator/profile?changePassword=1");
      } else {
        router.replace(roleHomePath(user.role));
      }
    } else if (status === "inactive") router.replace("/access-denied?reason=inactive");
    else router.replace("/login");
  }, [loading, status, user, router]);

  return <FullPageLoader label="Completing sign in…" />;
}
