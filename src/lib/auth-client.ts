"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";
import { getAuthBaseUrl } from "@/lib/env";

/**
 * Better Auth browser client. Requests go to the same-origin `/api/auth/*`
 * (proxied by next.config.ts to Express) so the session cookie is first-party.
 */
export const authClient = createAuthClient({
  baseURL: getAuthBaseUrl(),
  plugins: [jwtClient()],
});

export const authApi = {
  signInEmail: (email: string, password: string) =>
    authClient.signIn.email({ email, password, rememberMe: true }),
  signUpEmail: (input: { name: string; email: string; password: string; phone: string }) =>
    authClient.signUp.email(input as Parameters<typeof authClient.signUp.email>[0]),
  signOut: () => authClient.signOut(),
  changePassword: (input: { currentPassword: string; newPassword: string; revokeOtherSessions?: boolean }) =>
    authClient.changePassword({ ...input, revokeOtherSessions: input.revokeOtherSessions ?? true }),
  signInSocial: (provider: "google", callbackURL: string) =>
    authClient.signIn.social({ provider, callbackURL }),
};

export type AuthResult = { error: { message?: string; code?: string; status?: number } | null };
