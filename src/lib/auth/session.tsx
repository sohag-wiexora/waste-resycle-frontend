"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";
import { getMe } from "@/lib/api";
import { ApiError, clearAccessTokenCache } from "@/lib/api/http";
import type { PublicUser } from "@/types/api";

export type AuthStatus = "loading" | "active" | "inactive" | "unauthenticated";

interface AuthContextValue {
  user: PublicUser | null;
  status: AuthStatus;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface SessionShape {
  data: { user?: { id?: string } } | null;
  isPending: boolean;
  refetch: () => Promise<unknown>;
}

/** Result of calling the authoritative `GET /api/auth/me` for a Better Auth user id. */
interface MeResult {
  userId: string;
  user: PublicUser | null;
  inactive: boolean;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const session = authClient.useSession() as unknown as SessionShape;
  const [me, setMe] = useState<MeResult | null>(null);

  const signedIn = Boolean(session.data?.user?.id);
  const signedInId = session.data?.user?.id ?? null;

  // Fetch the authoritative user profile whenever Better Auth reports a signed-in user.
  // State is only set from async callbacks; the effective session status is derived during render.
  useEffect(() => {
    if (session.isPending || !signedIn || !signedInId) return;
    let cancelled = false;
    getMe()
      .then((result) => {
        if (cancelled) return;
        setMe({ userId: signedInId, user: result.user, inactive: false });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setMe({
          userId: signedInId,
          user: null,
          inactive: error instanceof ApiError && error.code === "ACCOUNT_INACTIVE",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [session.isPending, signedIn, signedInId]);

  const current = signedIn && signedInId && me?.userId === signedInId ? me : null;

  const status: AuthStatus = session.isPending
    ? "loading"
    : !signedIn
      ? "unauthenticated"
      : !current
        ? "loading"
        : current.inactive
          ? "inactive"
          : current.user
            ? "active"
            : "unauthenticated";

  const user = status === "active" ? (current?.user ?? null) : null;

  const refresh = useCallback(async () => {
    clearAccessTokenCache();
    let refreshed: unknown = null;
    try {
      refreshed = await session.refetch();
    } catch {
      // ignore — the refetch result below decides the effective status
    }
    const refreshedId =
      ((refreshed as { data?: { user?: { id?: string } } | null } | null)?.data?.user?.id) ?? null;
    if (!refreshedId) {
      setMe(null);
      return;
    }
    try {
      const result = await getMe();
      setMe({ userId: refreshedId, user: result.user, inactive: false });
    } catch (error) {
      setMe({
        userId: refreshedId,
        user: null,
        inactive: error instanceof ApiError && error.code === "ACCOUNT_INACTIVE",
      });
    }
  }, [session]);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch {
      // ignore network errors on sign-out; local state is still cleared
    }
    clearAccessTokenCache();
    setMe(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      loading: status === "loading",
      refresh,
      signOut,
    }),
    [user, status, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
