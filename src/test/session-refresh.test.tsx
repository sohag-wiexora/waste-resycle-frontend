import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/http";
import { createTestQueryClient } from "./utils";
import { makeRoleUser } from "./fixtures";
import type { PublicUser } from "@/types/api";

interface FakeSession {
  data: { user?: { id?: string } } | null;
  isPending: boolean;
  refetch: () => Promise<unknown>;
}

const authClientMock = vi.hoisted(() => ({
  useSession: vi.fn<() => FakeSession>(),
  signOut: vi.fn(async () => {}),
}));

const getMeMock = vi.hoisted(() => vi.fn<() => Promise<{ user: PublicUser }>>());

vi.mock("@/lib/auth-client", () => ({ authClient: authClientMock }));
vi.mock("@/lib/api", () => ({ getMe: getMeMock }));

import { AuthProvider, useAuth } from "@/lib/auth/session";

function Probe() {
  const { status, user, refresh } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="email">{user?.email ?? "none"}</span>
      <button type="button" onClick={() => void refresh()}>
        Refresh session
      </button>
    </div>
  );
}

describe("AuthProvider session refresh", () => {
  const customer = makeRoleUser("CUSTOMER", { id: "user-new", email: "new@example.com" });

  beforeEach(() => {
    authClientMock.useSession.mockReset();
    getMeMock.mockReset();
  });

  it("resolves the fresh refetched user id from GET /api/auth/me and exposes the active user", async () => {
    let session: FakeSession = {
      data: null,
      isPending: false,
      refetch: async () => {
        session = {
          data: { user: { id: "user-new" } },
          isPending: false,
          refetch: session.refetch,
        };
        return { data: session.data };
      },
    };
    authClientMock.useSession.mockImplementation(() => session);
    getMeMock.mockResolvedValue({ user: customer });

    const queryClient = createTestQueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");

    await act(async () => {
      screen.getByRole("button", { name: "Refresh session" }).click();
    });
    expect(getMeMock).toHaveBeenCalled();

    // Better Auth's useSession now reports the refreshed session user.
    rerender(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("active"));
    expect(screen.getByTestId("email")).toHaveTextContent("new@example.com");
  });

  it("marks a deactivated account as inactive instead of active", async () => {
    const session: FakeSession = { data: { user: { id: "user-old" } }, isPending: false, refetch: async () => ({ data: session.data }) };
    authClientMock.useSession.mockImplementation(() => session);
    getMeMock.mockRejectedValue(new ApiError(403, "ACCOUNT_INACTIVE", "Account deactivated"));

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("inactive"));
    expect(screen.getByTestId("email")).toHaveTextContent("none");
  });

  it("does not fall back to an active session when the profile lookup fails for another reason", async () => {
    const session: FakeSession = { data: { user: { id: "user-old" } }, isPending: false, refetch: async () => ({ data: session.data }) };
    authClientMock.useSession.mockImplementation(() => session);
    getMeMock.mockRejectedValue(new ApiError(503, "SERVICE_UNAVAILABLE", "Profile service unavailable"));

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated"));
    expect(screen.getByTestId("email")).toHaveTextContent("none");
  });
});
