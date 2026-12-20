import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeRoleUser } from "./fixtures";
import { renderWithQuery } from "./utils";
import type { PublicUser } from "@/types/api";

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace, push: nav.push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/register",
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

import { RegisterForm } from "@/components/auth/register-form";

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Ayesha Rahman");
  await user.type(screen.getByLabelText("Email address"), " Ayesha@Example.com ");
  await user.type(screen.getByLabelText("Phone number"), "01712345678");
  await user.type(screen.getByLabelText("Password"), "password123");
  await user.type(screen.getByLabelText("Confirm password"), "password123");
}

describe("RegisterForm", () => {
  beforeEach(() => {
    nav.replace.mockReset();
    authState.user = null;
    authState.status = "unauthenticated";
    authState.refresh.mockClear();
    authApiMock.signUpEmail.mockReset();
  });

  it("only creates customer accounts — there is no role selector", () => {
    renderWithQuery(<RegisterForm />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText(/New registrations are always customer accounts/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
  });

  it("shows validation errors for empty and mismatched input", async () => {
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);

    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Name must be at least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid phone number/)).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(authApiMock.signUpEmail).not.toHaveBeenCalled();
  });

  it("rejects mismatched confirmation passwords", async () => {
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);
    await fillValidForm(user);
    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "different123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(authApiMock.signUpEmail).not.toHaveBeenCalled();
  });

  it("submits only customer details and redirects to the customer dashboard", async () => {
    authApiMock.signUpEmail.mockResolvedValue({ error: null });
    server.use(http.get("*/api/auth/me", () => ok({ user: makeRoleUser("CUSTOMER") })));
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/dashboard"));
    expect(authApiMock.signUpEmail).toHaveBeenCalledTimes(1);
    const payload = authApiMock.signUpEmail.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).toEqual({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "password123",
    });
    expect(payload).not.toHaveProperty("role");
    expect(authState.refresh).toHaveBeenCalledTimes(1);
  });

  it("explains duplicate email errors clearly", async () => {
    authApiMock.signUpEmail.mockResolvedValue({ error: { message: "User already exists", status: 422 } });
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists. Try signing in instead.",
    );
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
