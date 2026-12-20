import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { fail, ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeRoleUser } from "./fixtures";
import { renderWithQuery } from "./utils";
import type { PublicUser } from "@/types/api";

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), next: null as string | null }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace, push: nav.push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(nav.next ? `next=${encodeURIComponent(nav.next)}` : ""),
  usePathname: () => "/login",
  useParams: () => ({}),
}));

const authState = vi.hoisted(() => ({
  user: null as PublicUser | null,
  status: "unauthenticated" as "loading" | "active" | "inactive" | "unauthenticated",
  loading: false,
  refresh: vi.fn(async () => {}),
  signOut: vi.fn(async () => {}),
}));

vi.mock("@/lib/auth/session", () => ({
  useAuth: () => authState,
}));

const authApiMock = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signUpEmail: vi.fn(),
  signInSocial: vi.fn(),
  changePassword: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/auth-client", () => ({
  authApi: authApiMock,
  authClient: {},
}));

import { LoginForm } from "@/components/auth/login-form";

describe("LoginForm", () => {
  beforeEach(() => {
    nav.replace.mockReset();
    nav.next = null;
    authState.user = null;
    authState.status = "unauthenticated";
    authState.refresh.mockClear();
    authApiMock.signInEmail.mockReset();
  });

  it("shows client-side validation messages for invalid input", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(authApiMock.signInEmail).not.toHaveBeenCalled();
  });

  it("signs in with normalized email, looks up the backend role and redirects to the role home", async () => {
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(
      http.get("*/api/auth/me", () =>
        ok({ user: makeRoleUser("OPERATOR", { mustChangePassword: false }) }),
      ),
    );
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "  KARIM@Loopwise.test ");
    await user.type(screen.getByLabelText("Password"), "operator123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/operator/dashboard"));
    expect(authApiMock.signInEmail).toHaveBeenCalledWith("karim@loopwise.test", "operator123");
    expect(authState.refresh).toHaveBeenCalledTimes(1);
  });

  it("does not honour an off-site or wrong-role ?next= redirect", async () => {
    nav.next = "//evil.example/phish";
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(http.get("*/api/auth/me", () => ok({ user: makeRoleUser("CUSTOMER") })));
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "customer123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/dashboard"));
    expect(nav.replace).not.toHaveBeenCalledWith(expect.stringContaining("evil.example"));
  });

  it("keeps a safe in-app ?next= path for the matching role", async () => {
    nav.next = "/dashboard/requests/req-1";
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(http.get("*/api/auth/me", () => ok({ user: makeRoleUser("CUSTOMER") })));
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "customer123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/dashboard/requests/req-1"));
  });

  it("shows the auth error returned by Better Auth without redirecting", async () => {
    authApiMock.signInEmail.mockResolvedValue({ error: { message: "Invalid email or password", status: 401 } });
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass1");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("shows server error messages from thrown requests", async () => {
    authApiMock.signInEmail.mockRejectedValue(new Error("Too many attempts"));
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts");
  });

  it("sends an operator with a temporary password to change it before entering the workspace", async () => {
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(
      http.get("*/api/auth/me", () =>
        ok({ user: makeRoleUser("OPERATOR", { mustChangePassword: true }) }),
      ),
    );
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "karim@loopwise.test");
    await user.type(screen.getByLabelText("Password"), "operator123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/operator/profile?changePassword=1"));
  });

  it("redirects a deactivated account to access-denied instead of treating it as a customer", async () => {
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(
      http.get("*/api/auth/me", () =>
        fail(403, "This account has been deactivated. Please contact support.", "ACCOUNT_INACTIVE"),
      ),
    );
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "customer123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/access-denied?reason=inactive"));
    expect(nav.replace).not.toHaveBeenCalledWith("/dashboard");
  });

  it("shows an error and does not fall back to a default role when the profile cannot be loaded", async () => {
    authApiMock.signInEmail.mockResolvedValue({ error: null });
    server.use(
      http.get("*/api/auth/me", () => fail(503, "Profile service temporarily unavailable", "SERVICE_UNAVAILABLE")),
    );
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "customer123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Profile service temporarily unavailable");
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("toggles password visibility with an accessible button", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });
});
