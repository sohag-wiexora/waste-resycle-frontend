import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { http } from "msw";
import type { PublicUser } from "@/types/api";

const authState = vi.hoisted(() => ({
  user: null as PublicUser | null,
  status: "unauthenticated" as "loading" | "active" | "inactive" | "unauthenticated",
}));

vi.mock("@/lib/auth/session", () => ({
  useAuth: () => authState,
}));

import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { parseSortValue } from "@/components/shared/sort-select";
import { RequestPickupCta } from "@/components/public/request-pickup-cta";
import { XLogoIcon } from "@/components/shared/social-icons";
import { SiteFooter } from "@/components/layout/site-footer";
import { FeaturedCategories } from "@/components/public/home-sections";
import { env } from "@/lib/env";
import { ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeMeta, makePublicCategory, makeRoleUser } from "./fixtures";
import { renderWithQuery } from "./utils";

function setAuth(status: typeof authState.status, user: PublicUser | null = null) {
  authState.status = status;
  authState.user = user;
}

describe("parseSortValue", () => {
  it("parses whitelisted field:order pairs", () => {
    expect(parseSortValue("name:asc", "createdAt")).toEqual({ sortBy: "name", sortOrder: "asc" });
    expect(parseSortValue("pricePerKg:desc", "createdAt")).toEqual({
      sortBy: "pricePerKg",
      sortOrder: "desc",
    });
  });

  it("falls back to the given field and desc order for malformed values", () => {
    expect(parseSortValue("", "createdAt")).toEqual({ sortBy: "createdAt", sortOrder: "desc" });
    expect(parseSortValue("name:sideways", "createdAt")).toEqual({ sortBy: "name", sortOrder: "desc" });
  });
});

describe("RequestPickupCta", () => {
  beforeEach(() => setAuth("unauthenticated"));

  it("sends signed-out visitors to login with a return path to the pickup wizard", () => {
    render(<RequestPickupCta />);
    const link = screen.getByRole("link", { name: /request pickup/i });
    expect(link).toHaveAttribute("href", "/login?next=%2Fdashboard%2Frequest-pickup");
  });

  it("sends customers straight to the pickup wizard", () => {
    setAuth("active", makeRoleUser("CUSTOMER"));
    render(<RequestPickupCta />);
    expect(screen.getByRole("link", { name: /request pickup/i })).toHaveAttribute(
      "href",
      "/dashboard/request-pickup",
    );
  });

  it("sends staff to their own role dashboard instead of the customer wizard", () => {
    setAuth("active", makeRoleUser("ADMIN"));
    const { unmount } = render(<RequestPickupCta />);
    expect(screen.getByRole("link", { name: /request pickup/i })).toHaveAttribute("href", "/admin/dashboard");
    unmount();

    setAuth("active", makeRoleUser("OPERATOR"));
    render(<RequestPickupCta />);
    expect(screen.getByRole("link", { name: /request pickup/i })).toHaveAttribute("href", "/operator/dashboard");
  });
});

describe("DateRangeFilter", () => {
  it("renders start/end date inputs constrained to each other and reports changes", () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const { rerender } = render(
      <DateRangeFilter
        idPrefix="requests"
        startDate=""
        endDate=""
        onStartDateChange={onStart}
        onEndDateChange={onEnd}
      />,
    );

    const start = screen.getByLabelText("From");
    const end = screen.getByLabelText("To");
    expect(start).toHaveAttribute("type", "date");
    expect(end).toHaveAttribute("type", "date");
    expect(start).not.toHaveAttribute("max");
    expect(end).not.toHaveAttribute("min");

    fireEvent.change(start, { target: { value: "2026-01-01" } });
    expect(onStart).toHaveBeenCalledWith("2026-01-01");

    rerender(
      <DateRangeFilter
        idPrefix="requests"
        startDate="2026-01-01"
        endDate="2026-01-31"
        onStartDateChange={onStart}
        onEndDateChange={onEnd}
      />,
    );
    expect(screen.getByLabelText("From")).toHaveAttribute("max", "2026-01-31");
    expect(screen.getByLabelText("To")).toHaveAttribute("min", "2026-01-01");

    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-02-01" } });
    expect(onEnd).toHaveBeenCalledWith("2026-02-01");
  });
});

describe("social brand icons", () => {
  it("renders the latest X logo as a decorative inline SVG", () => {
    const { container } = render(<XLogoIcon className="size-4" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
  });
});

describe("SiteFooter", () => {
  it("shows contact phone, social links, legal links, copyright and live category links", async () => {
    server.use(
      http.get("*/api/categories", () =>
        ok({
          items: [
            makePublicCategory({ id: "cat-plastic", name: "Plastic bottles" }),
            makePublicCategory({ id: "cat-paper", name: "Paper & cardboard" }),
          ],
          meta: makeMeta({ total: 2, limit: 6 }),
        }),
      ),
    );

    renderWithQuery(<SiteFooter />);

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: env.contactEmail })).toHaveAttribute(
      "href",
      `mailto:${env.contactEmail}`,
    );
    expect(screen.getByRole("link", { name: env.contactPhone })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /on x \(formerly twitter\)/i })).toHaveAttribute(
      "href",
      env.socialXUrl,
    );
    expect(screen.getByRole("link", { name: /on facebook/i })).toHaveAttribute("href", env.socialFacebookUrl);
    expect(screen.getByRole("link", { name: /on instagram/i })).toHaveAttribute("href", env.socialInstagramUrl);
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy-policy");
    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    expect(screen.getByText("© LOOPWISE. All rights reserved.")).toBeInTheDocument();

    const plasticLink = await screen.findByRole("link", { name: "Plastic bottles" });
    expect(plasticLink).toHaveAttribute("href", "/waste-categories?category=cat-plastic");
    expect(screen.getByRole("link", { name: "Paper & cardboard" })).toHaveAttribute(
      "href",
      "/waste-categories?category=cat-paper",
    );
    expect(screen.getByRole("link", { name: /view all categories/i })).toHaveAttribute("href", "/waste-categories");
  });

  it("falls back to a browse link when no categories are available", async () => {
    server.use(
      http.get("*/api/categories", () => ok({ items: [], meta: makeMeta({ total: 0, limit: 6 }) })),
    );
    renderWithQuery(<SiteFooter />);
    expect(await screen.findByRole("link", { name: /browse waste categories/i })).toHaveAttribute(
      "href",
      "/waste-categories",
    );
  });
});

describe("FeaturedCategories", () => {
  it("renders live categories with a Learn More link to that category", async () => {
    server.use(
      http.get("*/api/categories", () =>
        ok({
          items: [makePublicCategory({ id: "cat-glass", name: "Glass jars" })],
          meta: makeMeta({ total: 1, limit: 3 }),
        }),
      ),
    );
    renderWithQuery(<FeaturedCategories />);
    const learnMore = await screen.findByRole("link", { name: /learn more about glass jars/i });
    expect(learnMore).toHaveAttribute("href", "/waste-categories?category=cat-glass");
    expect(screen.getByText("BDT 20.00/kg")).toBeInTheDocument();
  });
});
