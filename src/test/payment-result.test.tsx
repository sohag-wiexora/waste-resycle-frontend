import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { http } from "msw";
import { fail, ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeMeta, makePayment, makeRequestDetail } from "./fixtures";
import { renderWithQuery } from "./utils";

const params = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(params.search),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/payment/success",
}));

import { PaymentResultView } from "@/components/payments/payment-result";

function useHappyBackend(overrides: { request?: ReturnType<typeof makeRequestDetail>; payment?: ReturnType<typeof makePayment> | null } = {}) {
  const request = overrides.request ?? makeRequestDetail({ id: "req-1", status: "PAID", paymentStatus: "PAID", finalFee: 4500 });
  const payment =
    overrides.payment === undefined ? makePayment({ status: "PAID", paidAt: "2026-01-16T09:00:00.000Z" }) : overrides.payment;
  server.use(
    http.get("*/api/customer/requests/:id", () => ok({ request })),
    http.get("*/api/customer/payments", () => ok({ items: payment ? [payment] : [], meta: makeMeta({ total: payment ? 1 : 0 }) })),
  );
}

describe("PaymentResultView — only server-verified state is trusted", () => {
  beforeEach(() => {
    params.search = "requestId=req-1&transactionId=TXN-ABC-123";
  });

  it("shows verified success only when the backend confirms the payment is PAID", async () => {
    useHappyBackend();
    renderWithQuery(<PaymentResultView kind="success" />, { queryClient: undefined });

    expect(await screen.findByRole("heading", { name: "Payment verified successfully" })).toBeInTheDocument();
    expect(screen.getByText(/The LOOPWISE server confirmed your payment/)).toBeInTheDocument();
    expect(screen.queryByText(/not a confirmed payment yet/i)).not.toBeInTheDocument();
  });

  it("treats a success redirect as unconfirmed while the server still reports PENDING", async () => {
    useHappyBackend({
      request: makeRequestDetail({ status: "AWAITING_PAYMENT", paymentStatus: "PENDING", finalFee: 4500 }),
      payment: makePayment({ status: "PENDING", paidAt: null }),
    });
    renderWithQuery(<PaymentResultView kind="success" />);

    expect(await screen.findByRole("heading", { name: "Verification is still in progress" })).toBeInTheDocument();
    expect(screen.getByText(/This is not a confirmed payment yet/)).toBeInTheDocument();
    expect(screen.queryByText("Payment verified successfully")).not.toBeInTheDocument();
  });

  it("shows the failure result with the gateway reason when the payment record is FAILED", async () => {
    params.search = "requestId=req-1&transactionId=TXN-ABC-123&reason=Insufficient+funds";
    useHappyBackend({
      request: makeRequestDetail({ status: "AWAITING_PAYMENT", paymentStatus: "FAILED", finalFee: 4500 }),
      payment: makePayment({ status: "FAILED", paidAt: null }),
    });
    renderWithQuery(<PaymentResultView kind="failed" />);

    expect(await screen.findByRole("heading", { name: "Payment failed — no payment was recorded" })).toBeInTheDocument();
    expect(screen.getByText(/\(Insufficient funds\)/)).toBeInTheDocument();
  });

  it("shows the cancelled state when the server has no paid record", async () => {
    params.search = "requestId=req-1&transactionId=TXN-ABC-123&reason=User+cancelled";
    useHappyBackend({
      request: makeRequestDetail({ status: "AWAITING_PAYMENT", paymentStatus: "PENDING", finalFee: 4500 }),
      payment: makePayment({ status: "PENDING", paidAt: null }),
    });
    renderWithQuery(<PaymentResultView kind="cancelled" />);

    expect(await screen.findByRole("heading", { name: "Payment cancelled — nothing was charged" })).toBeInTheDocument();
  });

  it("treats a gateway 'cancelled' result as paid when the verified backend record says PAID", async () => {
    useHappyBackend();
    renderWithQuery(<PaymentResultView kind="cancelled" />);

    expect(await screen.findByRole("heading", { name: "Payment verified successfully" })).toBeInTheDocument();
    expect(screen.getByText(/the verified server record shows this payment as paid/i)).toBeInTheDocument();
  });

  it("shows the completed heading when a verified paid request is already COMPLETED", async () => {
    useHappyBackend({
      request: makeRequestDetail({ status: "COMPLETED", paymentStatus: "PAID", finalFee: 4500 }),
    });
    renderWithQuery(<PaymentResultView kind="success" />);

    expect(await screen.findByRole("heading", { name: "Payment verified — request completed" })).toBeInTheDocument();
  });

  it("refuses to guess without requestId or transactionId references", () => {
    params.search = "";
    renderWithQuery(<PaymentResultView kind="success" />);
    expect(screen.getByRole("heading", { name: "No payment reference found" })).toBeInTheDocument();
    expect(screen.queryByText(/payment verified/i)).not.toBeInTheDocument();
  });

  it("shows an error state when the verification request fails", async () => {
    server.use(http.get("*/api/customer/requests/:id", () => fail(500, "Verification backend unavailable", "INTERNAL_ERROR")));
    renderWithQuery(<PaymentResultView kind="success" />);

    expect(await screen.findByText("We could not verify the payment result")).toBeInTheDocument();
    expect(screen.getByText("Verification backend unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Payment verified successfully")).not.toBeInTheDocument();
  });
});
