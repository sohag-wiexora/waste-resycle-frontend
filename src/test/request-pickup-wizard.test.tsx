import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { ok } from "./msw/handlers";
import { server } from "./msw/server";
import {
  makeMeta,
  makePublicArea,
  makePublicCategory,
  makeRequestDetail,
} from "./fixtures";
import { renderWithQuery } from "./utils";
import { addDaysDateInput } from "@/lib/format";
import RequestPickupPage from "@/app/(app)/dashboard/request-pickup/page";

const routerPush = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

function setupApi() {
  const created: unknown[] = [];
  server.use(
    http.get("*/api/categories", () =>
      ok({
        items: [
          makePublicCategory({ id: "cat-plastic", name: "Plastic bottles", pricePerKg: 2000 }),
          makePublicCategory({ id: "cat-paper", name: "Paper & cardboard", pricePerKg: 500 }),
        ],
        meta: makeMeta({ total: 2, limit: 100 }),
      }),
    ),
    http.get("*/api/areas", () =>
      ok({
        items: [makePublicArea({ id: "area-1", areaName: "Dhanmondi", cityOrDistrict: "Dhaka" })],
        meta: makeMeta({ total: 1, limit: 100 }),
      }),
    ),
    http.post("*/api/customer/requests", async ({ request }) => {
      created.push(await request.json());
      return ok({ request: makeRequestDetail({ status: "REQUESTED" }) });
    }),
  );
  return created;
}

describe("RequestPickupPage four-step wizard", () => {
  beforeEach(() => {
    routerPush.mockReset();
  });

  it("blocks step 1 until a category and valid weight are provided", async () => {
    setupApi();
    const user = userEvent.setup();
    renderWithQuery(<RequestPickupPage />);

    expect(await screen.findByRole("heading", { name: "1. Waste items" })).toBeInTheDocument();
    const stepper = screen.getByRole("list", { name: "Pickup request steps" });
    expect(stepper.querySelectorAll("li")).toHaveLength(4);

    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText("Choose a waste category")).toBeInTheDocument();
    expect(
      screen.getByText("Enter a weight between 0.001 and 1000 kg (up to 3 decimals)"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "2. Pickup details" })).not.toBeInTheDocument();
  });

  it("walks through all four steps and submits server-validated payload without client fee maths", async () => {
    const created = setupApi();
    const user = userEvent.setup();
    renderWithQuery(<RequestPickupPage />);

    // Step 1 — category + estimated weight
    await screen.findByRole("heading", { name: "1. Waste items" });
    await user.click(screen.getByLabelText("Waste category"));
    await user.click(await screen.findByRole("option", { name: /Plastic bottles/ }));
    await user.type(screen.getByLabelText("Estimated weight (kg)"), "2.5");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Step 2 — pickup details
    expect(await screen.findByRole("heading", { name: "2. Pickup details" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Full pickup address"), "House 12, Road 5, Dhanmondi");
    await user.click(screen.getByLabelText("Service area"));
    await user.click(await screen.findByRole("option", { name: /Dhanmondi/ }));
    await waitFor(() => expect(screen.getByLabelText("City")).toHaveValue("Dhaka"));
    fireEvent.change(screen.getByLabelText("Preferred date"), {
      target: { value: addDaysDateInput(3) },
    });
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Step 3 — optional photos & instructions (reaching it already proves step 2 validated)
    expect(await screen.findByRole("heading", { name: "3. Photos & instructions" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Step 4 — review; unit price and weight are shown, but no client-computed fee
    expect(await screen.findByRole("heading", { name: "4. Review your request" })).toBeInTheDocument();
    expect(screen.getByText("BDT 20.00 / kg")).toBeInTheDocument();
    expect(screen.getByText(/Estimated weight: 2\.5 kg/)).toBeInTheDocument();
    expect(screen.getByText(/No fee is calculated in your browser/i)).toBeInTheDocument();
    // 2.5 kg × BDT 20.00 would be BDT 50.00 if the browser performed fee arithmetic.
    expect(screen.queryByText(/BDT 50\.00/)).not.toBeInTheDocument();
    expect(created).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: /submit pickup request/i }));

    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({
      items: [{ categoryId: "cat-plastic", estimatedWeight: 2500 }],
      pickup: {
        address: "House 12, Road 5, Dhanmondi",
        areaId: "area-1",
        city: "Dhaka",
        preferredTimeSlot: "MORNING",
      },
    });
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/dashboard/requests/req-1"));
  });

  it("lets a customer jump back to a completed step from the stepper", async () => {
    setupApi();
    const user = userEvent.setup();
    renderWithQuery(<RequestPickupPage />);

    await screen.findByRole("heading", { name: "1. Waste items" });
    await user.click(screen.getByLabelText("Waste category"));
    await user.click(await screen.findByRole("option", { name: /Plastic bottles/ }));
    await user.type(screen.getByLabelText("Estimated weight (kg)"), "1");
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await screen.findByRole("heading", { name: "2. Pickup details" });

    const stepOne = screen.getByRole("button", { name: /step 1 of 4/i });
    expect(stepOne).toBeEnabled();
    await user.click(stepOne);
    expect(await screen.findByRole("heading", { name: "1. Waste items" })).toBeInTheDocument();
    expect(screen.getByLabelText("Estimated weight (kg)")).toHaveValue("1");
  });
});
