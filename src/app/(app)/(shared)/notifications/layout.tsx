import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  description: "Pickup approvals, scheduling updates, payments and recycling activity for your account.",
};

export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
