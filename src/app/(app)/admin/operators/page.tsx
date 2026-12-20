import type { Metadata } from "next";
import PageClient from "./page-client";

/**
 * Client-rendered page inside an auth-gated workspace. Session state is only
 * available in the browser (in-memory token), so this segment opts out of
 * instant-navigation validation while the guard resolves the session.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Operators",
  description: "Manage field operator accounts, availability and assignments.",
};

export default function Page() {
  return <PageClient />;
}
