"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/session";
import { roleHomePath } from "@/lib/nav";

export const REQUEST_PICKUP_PATH = "/dashboard/request-pickup";

/**
 * Auth-aware target for the primary "Request Pickup" call to action:
 * - customers go straight to the pickup wizard;
 * - signed-out visitors go to sign in and return to the wizard;
 * - staff go to their own dashboard (they cannot create customer requests).
 */
export function useRequestPickupHref(): string {
  const { user, status } = useAuth();
  if (status === "loading") return REQUEST_PICKUP_PATH;
  if (!user) return `/login?next=${encodeURIComponent(REQUEST_PICKUP_PATH)}`;
  if (user.role === "CUSTOMER") return REQUEST_PICKUP_PATH;
  return roleHomePath(user.role);
}

export function RequestPickupCta({
  label = "Request Pickup",
  className,
  variant = "default",
  size = "default",
  showArrow = true,
}: {
  label?: string;
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  showArrow?: boolean;
}) {
  const href = useRequestPickupHref();
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link href={href}>
        {label}
        {showArrow && <ArrowRight className="size-4" aria-hidden="true" />}
      </Link>
    </Button>
  );
}
