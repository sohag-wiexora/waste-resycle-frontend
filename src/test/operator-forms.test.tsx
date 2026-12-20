import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { fail, ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeRecyclingRecord, makeRequestDetail, makeRequestItem, makeRecyclingCenter } from "./fixtures";
import { renderWithQuery } from "./utils";
import { todayDateInput } from "@/lib/format";
import { CollectionForm } from "@/components/operator/collection-form";
import { RecyclingForm } from "@/components/operator/recycling-form";
import { ScheduleForm } from "@/components/operator/schedule-form";
import type { RequestDetail } from "@/types/api";

describe("ScheduleForm", () => {
  beforeEach(() => {
    server.use(
      http.patch("*/api/operator/requests/:id/schedule", async () =>
        ok({ request: makeRequestDetail({ status: "SCHEDULED" }) }),
      ),
    );
  });

  it("confirms the pickup with the default date (today) and MORNING slot", async () => {
    let captured: unknown = null;
    server.use(
      http.patch("*/api/operator/requests/:id/schedule", async ({ request }) => {
        captured = await request.json();
        return ok({ request: makeRequestDetail({ status: "SCHEDULED" }) });
      }),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    renderWithQuery(<ScheduleForm requestId="req-1" onDone={onDone} />);

    expect(screen.getByRole("combobox")).toHaveTextContent("Morning (08:00 - 12:00)");
    await user.click(screen.getByRole("button", { name: /confirm pickup schedule/i }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(captured).toEqual({ confirmedDate: todayDateInput(), confirmedTimeSlot: "MORNING" });
  });

  it("rejects a past collection date before calling the API", async () => {
    let calls = 0;
    server.use(
      http.patch("*/api/operator/requests/:id/schedule", () => {
        calls += 1;
        return ok({ request: makeRequestDetail() });
      }),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    const { container } = renderWithQuery(<ScheduleForm requestId="req-1" onDone={onDone} />);

    const dateInput = container.querySelector("#schedule-date") as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: "2020-01-01" } });
    await user.click(screen.getByRole("button", { name: /confirm pickup schedule/i }));

    expect(await screen.findByText("Choose today or a future date.")).toBeInTheDocument();
    expect(calls).toBe(0);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("shows the backend error and does not call onDone when scheduling is rejected", async () => {
    server.use(
      http.patch("*/api/operator/requests/:id/schedule", () =>
        fail(409, "Only approved requests can be scheduled", "INVALID_STATUS"),
      ),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    renderWithQuery(<ScheduleForm requestId="req-1" onDone={onDone} />);

    await user.click(screen.getByRole("button", { name: /confirm pickup schedule/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only approved requests can be scheduled");
    expect(onDone).not.toHaveBeenCalled();
  });
});

function collectionRequest(): RequestDetail {
  return makeRequestDetail({
    status: "SCHEDULED",
    items: [
      makeRequestItem({ categoryId: "cat-plastic", categoryNameSnapshot: "Plastic bottles" }),
      makeRequestItem({
        categoryId: "cat-paper",
        categoryName: "Paper & cardboard",
        categoryNameSnapshot: "Paper & cardboard",
      }),
    ],
  });
}

describe("CollectionForm", () => {
  beforeEach(() => {
    server.use(
      http.patch("*/api/operator/requests/:id/collection", () =>
        ok({ request: makeRequestDetail({ status: "AWAITING_PAYMENT", paymentStatus: "UNPAID" }) }),
      ),
    );
  });

  it("requires a valid actual weight for every category", async () => {
    let calls = 0;
    server.use(
      http.patch("*/api/operator/requests/:id/collection", () => {
        calls += 1;
        return ok({ request: makeRequestDetail() });
      }),
    );
    const user = userEvent.setup();
    const { container } = renderWithQuery(<CollectionForm request={collectionRequest()} onDone={vi.fn(async () => {})} />);

    await user.click(screen.getByRole("button", { name: /record collection/i }));

    expect(
      await screen.findAllByText("Enter actual weight in kg (0.001–1000 kg, up to 3 decimals)"),
    ).toHaveLength(2);
    expect(calls).toBe(0);

    fireEvent.change(container.querySelector("#collect-cat-plastic")!, { target: { value: "0" } });
    fireEvent.change(container.querySelector("#collect-cat-paper")!, { target: { value: "1000.001" } });
    await user.click(screen.getByRole("button", { name: /record collection/i }));
    expect(calls).toBe(0);
  });

  it("rejects a future collection date", async () => {
    const user = userEvent.setup();
    const { container } = renderWithQuery(<CollectionForm request={collectionRequest()} onDone={vi.fn(async () => {})} />);

    fireEvent.change(container.querySelector("#collect-cat-plastic")!, { target: { value: "2.1" } });
    fireEvent.change(container.querySelector("#collect-cat-paper")!, { target: { value: "0.5" } });
    fireEvent.change(container.querySelector("#collection-date")!, { target: { value: "2999-01-01" } });
    await user.click(screen.getByRole("button", { name: /record collection/i }));

    expect(await screen.findByText("Collection date cannot be in the future.")).toBeInTheDocument();
  });

  it("submits exact gram integers and leaves the final fee to the server", async () => {
    let captured: { items: unknown; collectionDate?: string; collectionNotes?: string; collectionProofUrl?: string } | null = null;
    server.use(
      http.patch("*/api/operator/requests/:id/collection", async ({ request }) => {
        captured = (await request.json()) as typeof captured;
        return ok({ request: makeRequestDetail({ status: "AWAITING_PAYMENT" }) });
      }),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    const { container } = renderWithQuery(<CollectionForm request={collectionRequest()} onDone={onDone} />);

    fireEvent.change(container.querySelector("#collect-cat-plastic")!, { target: { value: "2.125" } });
    fireEvent.change(container.querySelector("#collect-cat-paper")!, { target: { value: "0.5" } });
    await user.click(screen.getByRole("button", { name: /record collection/i }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(captured).toEqual({
      items: [
        { categoryId: "cat-plastic", actualWeight: 2125 },
        { categoryId: "cat-paper", actualWeight: 500 },
      ],
      collectionDate: todayDateInput(),
    });
    expect(captured).not.toHaveProperty("finalFee");
    expect(captured).not.toHaveProperty("estimatedFee");
  });

  it("surfaces server validation errors without calling onDone", async () => {
    server.use(
      http.patch("*/api/operator/requests/:id/collection", () =>
        fail(422, "Actual weight is out of the allowed range", "VALIDATION_ERROR"),
      ),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    const { container } = renderWithQuery(<CollectionForm request={collectionRequest()} onDone={onDone} />);

    fireEvent.change(container.querySelector("#collect-cat-plastic")!, { target: { value: "2.1" } });
    fireEvent.change(container.querySelector("#collect-cat-paper")!, { target: { value: "0.5" } });
    await user.click(screen.getByRole("button", { name: /record collection/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Actual weight is out of the allowed range");
    expect(onDone).not.toHaveBeenCalled();
  });
});

function recyclingRequest(records: ReturnType<typeof makeRecyclingRecord>[] = []): RequestDetail {
  return makeRequestDetail({
    status: "COLLECTED",
    items: [
      makeRequestItem({
        categoryId: "cat-plastic",
        categoryNameSnapshot: "Plastic bottles",
        actualWeight: 2100,
      }),
      makeRequestItem({
        categoryId: "cat-paper",
        categoryName: "Paper & cardboard",
        categoryNameSnapshot: "Paper & cardboard",
        actualWeight: 1000,
      }),
    ],
    recycling: {
      records,
      summary: {
        totalCategories: 2,
        recordedCategories: records.length,
        processedCategories: records.filter((record) => record.processingStatus === "PROCESSED").length,
        allProcessed: false,
        totalRecyclableWeight: 0,
        totalNonRecyclableWeight: 0,
      },
    },
  });
}

const centers = [makeRecyclingCenter()];

describe("RecyclingForm", () => {
  beforeEach(() => {
    server.use(
      http.patch("*/api/operator/requests/:id/recycling", () => ok({ request: recyclingRequest() })),
    );
  });

  it("requires recyclable + non-recyclable to equal the collected weight", async () => {
    let calls = 0;
    server.use(
      http.patch("*/api/operator/requests/:id/recycling", () => {
        calls += 1;
        return ok({ request: recyclingRequest() });
      }),
    );
    const user = userEvent.setup();
    const { container } = renderWithQuery(
      <RecyclingForm request={recyclingRequest()} centers={centers} onDone={vi.fn(async () => {})} />,
    );

    fireEvent.change(container.querySelector("#recyclable-cat-plastic")!, { target: { value: "2" } });
    fireEvent.change(container.querySelector("#non-recyclable-cat-plastic")!, { target: { value: "0.05" } });
    fireEvent.change(container.querySelector("#recyclable-cat-paper")!, { target: { value: "0.7" } });
    fireEvent.change(container.querySelector("#non-recyclable-cat-paper")!, { target: { value: "0.3" } });
    await user.click(screen.getByRole("button", { name: /save recycling records/i }));

    expect(
      await screen.findByText("Recyclable + non-recyclable must equal the collected weight of 2.1 kg."),
    ).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it("submits integer gram weights for pending categories", async () => {
    const payloads: Array<{ records: unknown[] }> = [];
    server.use(
      http.patch("*/api/operator/requests/:id/recycling", async ({ request }) => {
        payloads.push((await request.json()) as { records: unknown[] });
        return ok({ request: recyclingRequest() });
      }),
    );
    const onDone = vi.fn(async () => {});
    const user = userEvent.setup();
    const { container } = renderWithQuery(
      <RecyclingForm request={recyclingRequest()} centers={centers} onDone={onDone} />,
    );

    fireEvent.change(container.querySelector("#recyclable-cat-plastic")!, { target: { value: "1.9" } });
    fireEvent.change(container.querySelector("#non-recyclable-cat-plastic")!, { target: { value: "0.2" } });
    fireEvent.change(container.querySelector("#recyclable-cat-paper")!, { target: { value: "0.75" } });
    fireEvent.change(container.querySelector("#non-recyclable-cat-paper")!, { target: { value: "0.25" } });
    fireEvent.change(container.querySelector("#notes-cat-paper")!, { target: { value: "  Dry and clean  " } });
    await user.click(screen.getByRole("button", { name: /save recycling records/i }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(payloads).toHaveLength(1);
    expect(payloads[0]?.records).toEqual([
      { categoryId: "cat-plastic", recyclableWeight: 1900, nonRecyclableWeight: 200, processingStatus: "PENDING" },
      {
        categoryId: "cat-paper",
        recyclableWeight: 750,
        nonRecyclableWeight: 250,
        processingNotes: "Dry and clean",
        processingStatus: "PENDING",
      },
    ]);
  });

  it("locks processed categories so they cannot be edited or re-saved", async () => {
    const payloads: Array<{ records: Array<{ categoryId: string }> }> = [];
    server.use(
      http.patch("*/api/operator/requests/:id/recycling", async ({ request }) => {
        payloads.push((await request.json()) as { records: Array<{ categoryId: string }> });
        return ok({ request: recyclingRequest() });
      }),
    );
    const processed = makeRecyclingRecord({ categoryId: "cat-plastic", categoryName: "Plastic bottles" });
    const user = userEvent.setup();
    const { container } = renderWithQuery(
      <RecyclingForm request={recyclingRequest([processed])} centers={centers} onDone={vi.fn(async () => {})} />,
    );

    expect(screen.getByText("1 of 2 categories are already processed and can no longer be edited.")).toBeInTheDocument();
    expect(container.querySelector("#recyclable-cat-plastic")).toBeNull();
    expect(container.querySelector("#non-recyclable-cat-plastic")).toBeNull();
    expect(screen.getAllByText("Processed").length).toBeGreaterThan(0);

    fireEvent.change(container.querySelector("#recyclable-cat-paper")!, { target: { value: "0.8" } });
    fireEvent.change(container.querySelector("#non-recyclable-cat-paper")!, { target: { value: "0.2" } });
    await user.click(screen.getByRole("button", { name: /save recycling records/i }));

    await waitFor(() => expect(payloads).toHaveLength(1));
    expect(payloads[0]!.records.map((record) => record.categoryId)).toEqual(["cat-paper"]);
  });

  it("shows a read-only completion message when every category is processed", () => {
    const processed = [
      makeRecyclingRecord({ id: "rec-1", categoryId: "cat-plastic", categoryName: "Plastic bottles" }),
      makeRecyclingRecord({ id: "rec-2", categoryId: "cat-paper", categoryName: "Paper & cardboard" }),
    ];
    renderWithQuery(
      <RecyclingForm request={recyclingRequest(processed)} centers={centers} onDone={vi.fn(async () => {})} />,
    );

    expect(
      screen.getByText("Every category on this request is recorded and processed. The request can now be completed."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /save recycling records/i })).not.toBeInTheDocument();
  });
});
