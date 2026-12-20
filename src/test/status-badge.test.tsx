import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "@/components/shared/status-badge";
import { expectNoAxeViolations } from "./utils";

describe("StatusBadge", () => {
  it("renders each request status with its own exact label", () => {
    const cases: Array<[string, string]> = [
      ["REQUESTED", "Requested"],
      ["APPROVED", "Approved"],
      ["REJECTED", "Rejected"],
      ["SCHEDULED", "Scheduled"],
      ["COLLECTED", "Collected"],
      ["AWAITING_PAYMENT", "Awaiting payment"],
      ["PAID", "Paid"],
      ["COMPLETED", "Completed"],
      ["CANCELLED", "Cancelled"],
    ];
    for (const [status, label] of cases) {
      const { unmount } = render(<StatusBadge kind="request" status={status} />);
      expect(screen.getByText(label)).toBeInTheDocument();
      unmount();
    }
  });

  it("keeps payment statuses separate from request statuses", () => {
    const paymentCases: Array<[string, string]> = [
      ["UNPAID", "Unpaid"],
      ["PENDING", "Pending"],
      ["PAID", "Paid"],
      ["FAILED", "Failed"],
    ];
    for (const [status, label] of paymentCases) {
      const { unmount } = render(<StatusBadge kind="payment" status={status} />);
      expect(screen.getByText(label)).toBeInTheDocument();
      unmount();
    }
  });

  it("renders recycling, active and missing statuses gracefully", () => {
    const { rerender } = render(<StatusBadge kind="recycling" status="PENDING" />);
    expect(screen.getByText("Pending")).toBeInTheDocument();
    rerender(<StatusBadge kind="recycling" status="PROCESSED" />);
    expect(screen.getByText("Processed")).toBeInTheDocument();
    rerender(<StatusBadge kind="active" status="INACTIVE" />);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    rerender(<StatusBadge kind="request" status={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("has no automated accessibility violations", async () => {
    const { container } = render(
      <main>
        <StatusBadge kind="request" status="AWAITING_PAYMENT" />
      </main>,
    );
    await expectNoAxeViolations(container);
  });
});
