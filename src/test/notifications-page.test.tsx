import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeMeta, makeNotification, makeRoleUser } from "./fixtures";
import { renderWithQuery } from "./utils";
import type { PublicUser, Role } from "@/types/api";

const authState = vi.hoisted(() => ({
  user: null as PublicUser | null,
  status: "active" as "loading" | "active" | "inactive" | "unauthenticated",
  loading: false,
  refresh: vi.fn(async () => {}),
  signOut: vi.fn(async () => {}),
}));

vi.mock("@/lib/auth/session", () => ({
  useAuth: () => authState,
}));

import NotificationsPage from "@/app/(app)/(shared)/notifications/page";

function setRole(role: Role) {
  authState.user = makeRoleUser(role);
}

const unread = makeNotification({ id: "notif-1", title: "Request approved", requestId: "req-1", readAt: null });
const read = makeNotification({
  id: "notif-2",
  title: "Payment received",
  requestId: "req-2",
  type: "PAYMENT_COMPLETED",
  readAt: "2026-01-16T08:00:00.000Z",
});

describe("NotificationsPage", () => {
  beforeEach(() => {
    setRole("CUSTOMER");
    server.use(
      http.get("*/api/notifications", ({ request }) => {
        const url = new URL(request.url);
        const unreadOnly = url.searchParams.get("unreadOnly") === "true";
        const items = unreadOnly ? [unread] : [unread, read];
        return ok({ items, meta: makeMeta({ total: items.length }) });
      }),
      http.patch("*/api/notifications/:id/read", () => ok({ notification: { ...unread, readAt: "2026-01-17T09:00:00.000Z" } })),
      http.patch("*/api/notifications/read-all", () => ok({ updated: 1 })),
    );
  });

  it("shows unread count, messages and request links per CUSTOMER role", async () => {
    renderWithQuery(<NotificationsPage />);

    expect(await screen.findByRole("heading", { name: "Request approved" })).toBeInTheDocument();
    expect(screen.getByText("Payment received")).toBeInTheDocument();
    expect(screen.getByText("1 unread on this page · 2 total")).toBeInTheDocument();
    expect(screen.getAllByText("Unread").filter((el) => el.tagName === "SPAN")).toHaveLength(1);

    const links = screen.getAllByRole("link", { name: /open request/i });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/dashboard/requests/req-1",
      "/dashboard/requests/req-2",
    ]);
  });

  it("links OPERATOR and ADMIN users to their own request detail pages", async () => {
    setRole("OPERATOR");
    const { unmount } = renderWithQuery(<NotificationsPage />);
    expect(await screen.findAllByRole("link", { name: /open request/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /open request/i })[0]).toHaveAttribute(
      "href",
      "/operator/requests/req-1",
    );
    unmount();

    setRole("ADMIN");
    renderWithQuery(<NotificationsPage />);
    expect(await screen.findAllByRole("link", { name: /open request/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /open request/i })[0]).toHaveAttribute(
      "href",
      "/admin/requests/req-1",
    );
  });

  it("marks a single notification as read and refreshes the inbox", async () => {
    const readCalls: string[] = [];
    let listCalls = 0;
    server.use(
      http.get("*/api/notifications", () => {
        listCalls += 1;
        const items =
          listCalls === 1
            ? [unread, read]
            : [{ ...unread, readAt: "2026-01-17T09:00:00.000Z" }, read];
        return ok({ items, meta: makeMeta({ total: items.length }) });
      }),
      http.patch("*/api/notifications/:id/read", ({ params }) => {
        readCalls.push(String(params.id));
        return ok({ notification: { ...unread, readAt: "2026-01-17T09:00:00.000Z" } });
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<NotificationsPage />);

    await user.click(await screen.findByRole("button", { name: "Mark as read" }));

    await waitFor(() => expect(readCalls).toEqual(["notif-1"]));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Mark as read" })).not.toBeInTheDocument());
    expect(screen.getByText("0 unread on this page · 2 total")).toBeInTheDocument();
  });

  it("marks all notifications as read through the read-all endpoint", async () => {
    let readAllCalls = 0;
    server.use(
      http.patch("*/api/notifications/read-all", () => {
        readAllCalls += 1;
        return ok({ updated: 1 });
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<NotificationsPage />);

    await user.click(await screen.findByRole("button", { name: /mark all as read/i }));
    await waitFor(() => expect(readAllCalls).toBe(1));
  });

  it("requests the unread scope from the server and shows the empty-unread state with a reset action", async () => {
    const scopes: Array<string | null> = [];
    server.use(
      http.get("*/api/notifications", ({ request }) => {
        const url = new URL(request.url);
        scopes.push(url.searchParams.get("unreadOnly"));
        const items = url.searchParams.get("unreadOnly") === "true" ? [] : [unread, read];
        return ok({ items, meta: makeMeta({ total: items.length }) });
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<NotificationsPage />);

    expect(await screen.findByRole("heading", { name: "Request approved" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unread" }));

    expect(await screen.findByText("No unread notifications")).toBeInTheDocument();
    expect(scopes).toContain("true");
    expect(screen.getByRole("button", { name: "Unread" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: /show all notifications/i }));
    expect(await screen.findByRole("heading", { name: "Request approved" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  });
});
