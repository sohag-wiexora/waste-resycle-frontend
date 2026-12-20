import type { Metadata } from "next";
import PageClient from "./page-client";

/**
 * Client-rendered page inside an auth-gated workspace. Session state is only
 * available in the browser (in-memory token), so this segment opts out of
 * instant-navigation validation while the guard resolves the session.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Request details",
  description: "Admin view of a pickup request, its timeline, operator and payment.",
};

export default function Page() {
  return <PageClient />;
}
