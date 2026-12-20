import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PublicUser } from "@/types/api";

const nav = vi.hoisted(() => ({
  replace: vi.fn(),
  pathname: "/dashboard/requests",
  search: "status=PAID",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace, push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const authState = vi.hoisted(() => ({
  user: null as PublicUser | null,
  status: "loading" as "loading" | "active" | "inactive" | "unauthenticated",
  loading: true,
  refresh: vi.fn(async () => {}),
  signOut: vi.fn(async () => {}),
}));

vi.mock("@/lib/auth/session", () => ({
  useAuth: () => authState,
}));

import { AuthGuard, RoleGuard } from "@/lib/auth/guard";
import { makeRoleUser } from "./fixtures";

function setAuth(
  status: "loading" | "active" | "inactive" | "unauthenticated",
  user: PublicUser | null = null,
) {
  authState.status = status;
  authState.user = user;
  authState.loading = status === "loading";
}

describe("AuthGuard", () => {
  beforeEach(() => {
    nav.replace.mockReset();
    nav.pathname = "/dashboard/requests";
    nav.search = "status=PAID";
    setAuth("loading");
  });

  it("shows a loading state while the session is being checked", () => {
    render(
      <AuthGuard>
        <p>Protected content</p>
      </AuthGuard>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Checking your session…");
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated visitors to login with the encoded return path", () => {
    setAuth("unauthenticated");
    render(
      <AuthGuard>
        <p>Protected content</p>
      </AuthGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/login?next=%2Fdashboard%2Frequests%3Fstatus%3DPAID");
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("redirects inactive accounts to access-denied with a reason", () => {
    setAuth("inactive");
    render(
      <AuthGuard>
        <p>Protected content</p>
      </AuthGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/access-denied?reason=inactive");
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("renders children for an active customer", () => {
    setAuth("active", makeRoleUser("CUSTOMER"));
    render(
      <AuthGuard>
        <p>Protected content</p>
      </AuthGuard>,
    );
    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("forces an operator with a temporary password to the profile page", () => {
    setAuth("active", makeRoleUser("OPERATOR", { mustChangePassword: true }));
    nav.pathname = "/operator/requests";
    nav.search = "";
    const { unmount } = render(
      <AuthGuard>
        <p>Operator workspace</p>
      </AuthGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/operator/profile?changePassword=1");
    expect(screen.queryByText("Operator workspace")).not.toBeInTheDocument();
    unmount();
  });

  it("lets that operator use the profile page so the password can be changed", () => {
    setAuth("active", makeRoleUser("OPERATOR", { mustChangePassword: true }));
    nav.pathname = "/operator/profile";
    nav.search = "changePassword=1";
    render(
      <AuthGuard>
        <p>Change password form</p>
      </AuthGuard>,
    );
    expect(nav.replace).not.toHaveBeenCalled();
    expect(screen.getByText("Change password form")).toBeInTheDocument();
  });
});

describe("RoleGuard", () => {
  beforeEach(() => {
    nav.replace.mockReset();
    setAuth("active", makeRoleUser("CUSTOMER"));
  });

  it("renders children when the role matches", () => {
    render(
      <RoleGuard role="CUSTOMER">
        <p>Customer area</p>
      </RoleGuard>,
    );
    expect(screen.getByText("Customer area")).toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("redirects a customer away from the admin area", () => {
    render(
      <RoleGuard role="ADMIN">
        <p>Admin area</p>
      </RoleGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/access-denied");
    expect(screen.queryByText("Admin area")).not.toBeInTheDocument();
  });

  it("redirects an operator away from the customer area", () => {
    setAuth("active", makeRoleUser("OPERATOR"));
    render(
      <RoleGuard role="CUSTOMER">
        <p>Customer area</p>
      </RoleGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/access-denied");
    expect(screen.queryByText("Customer area")).not.toBeInTheDocument();
  });

  it("redirects an admin away from the operator area", () => {
    setAuth("active", makeRoleUser("ADMIN"));
    render(
      <RoleGuard role="OPERATOR">
        <p>Operator area</p>
      </RoleGuard>,
    );
    expect(nav.replace).toHaveBeenCalledWith("/access-denied");
    expect(screen.queryByText("Operator area")).not.toBeInTheDocument();
  });
});
