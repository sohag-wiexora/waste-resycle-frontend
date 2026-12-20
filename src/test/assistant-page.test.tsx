import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { fail, ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeAiReply } from "./fixtures";
import { renderWithQuery } from "./utils";
import { LIMITS } from "@/types/api";
import AssistantPage from "@/app/(app)/(shared)/assistant/page";

describe("AssistantPage", () => {
  beforeEach(() => {
    server.use(
      http.post("*/api/ai/chat", async () => ok(makeAiReply({ reply: "Sorted plastic goes in the recycling bin.", model: "gemini-test" }))),
    );
  });

  it("sends a suggested question and renders the assistant reply with the answering model", async () => {
    const payloads: Array<{ messages: Array<{ role: string; content: string }> }> = [];
    server.use(
      http.post("*/api/ai/chat", async ({ request }) => {
        payloads.push((await request.json()) as { messages: Array<{ role: string; content: string }> });
        return ok(makeAiReply({ reply: "Sorted plastic goes in the recycling bin.", model: "gemini-test" }));
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);

    expect(screen.getByRole("heading", { name: "How can I help with your recycling?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /which waste categories can I request for pickup\?/i }));

    expect(await screen.findByText("Sorted plastic goes in the recycling bin.")).toBeInTheDocument();
    expect(screen.getByText("Answered by gemini-test")).toBeInTheDocument();
    expect(payloads[0]?.messages).toEqual([
      { role: "user", content: "Which waste categories can I request for pickup?" },
    ]);
    expect(screen.getByText("Clear chat")).toBeInTheDocument();
  });

  it("sends typed messages with the prior history and lets the user clear the chat", async () => {
    const payloads: Array<{ messages: Array<{ role: string; content: string }> }> = [];
    server.use(
      http.post("*/api/ai/chat", async ({ request }) => {
        const body = (await request.json()) as { messages: Array<{ role: string; content: string }> };
        payloads.push(body);
        return ok(makeAiReply({ reply: `Reply #${payloads.length}` }));
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);

    const textarea = screen.getByLabelText("Message the assistant");
    await user.type(textarea, "How are fees calculated?");
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(await screen.findByText("Reply #1")).toBeInTheDocument();

    await user.type(textarea, "And payments?");
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(await screen.findByText("Reply #2")).toBeInTheDocument();

    expect(payloads[1]?.messages).toEqual([
      { role: "user", content: "How are fees calculated?" },
      { role: "assistant", content: "Reply #1" },
      { role: "user", content: "And payments?" },
    ]);

    await user.click(screen.getByRole("button", { name: /clear chat/i }));
    expect(screen.getByRole("heading", { name: "How can I help with your recycling?" })).toBeInTheDocument();
    expect(screen.queryByText("Reply #2")).not.toBeInTheDocument();
  });

  it("rolls back the unanswered message, restores the draft and shows the error when the API fails", async () => {
    let calls = 0;
    server.use(
      http.post("*/api/ai/chat", () => {
        calls += 1;
        return fail(429, "Assistant rate limit reached. Try again shortly.", "RATE_LIMITED");
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);

    const textarea = screen.getByLabelText("Message the assistant");
    await user.type(textarea, "Why was my request rejected?");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Assistant rate limit reached. Try again shortly.")).toBeInTheDocument();
    expect(calls).toBe(1);
    expect(textarea).toHaveValue("Why was my request rejected?");
    expect(screen.getByRole("heading", { name: "How can I help with your recycling?" })).toBeInTheDocument();
    expect(screen.queryByText(/You said:/)).not.toBeInTheDocument();
  });

  it("shows an expiry notice and a sign-in link when the session is rejected with 401", async () => {
    server.use(
      http.post("*/api/ai/chat", () => fail(401, "Unauthorized", "UNAUTHORIZED")),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);

    const textarea = screen.getByLabelText("Message the assistant");
    await user.type(textarea, "Is my session still valid?");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Your session has expired. Sign in again to continue chatting.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in again" })).toHaveAttribute("href", "/login?next=%2Fassistant");
    expect(textarea).toHaveValue("Is my session still valid?");
    expect(screen.getAllByText("Is my session still valid?").every((node) => node.tagName === "TEXTAREA")).toBe(true);
  });

  it("rejects messages longer than the backend limit without calling the API", async () => {
    let calls = 0;
    server.use(
      http.post("*/api/ai/chat", () => {
        calls += 1;
        return ok(makeAiReply());
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);

    const textarea = screen.getByLabelText("Message the assistant");
    fireEvent.change(textarea, { target: { value: "x".repeat(LIMITS.MAX_MESSAGE_CHARS + 1) } });
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(
      await screen.findByText(`Messages can be at most ${LIMITS.MAX_MESSAGE_CHARS} characters.`),
    ).toBeInTheDocument();
    expect(calls).toBe(0);
    expect(textarea).toHaveAttribute("maxlength", String(LIMITS.MAX_MESSAGE_CHARS));
  });

  it("trims history to the 20-message / 12,000-character context window", async () => {
    const payloads: Array<{ messages: Array<{ role: string; content: string }> }> = [];
    server.use(
      http.post("*/api/ai/chat", async ({ request }) => {
        payloads.push((await request.json()) as { messages: Array<{ role: string; content: string }> });
        return ok(makeAiReply({ reply: "ok" }));
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<AssistantPage />);
    const textarea = screen.getByLabelText("Message the assistant");

    for (let index = 0; index < 12; index += 1) {
      await user.clear(textarea);
      await user.type(textarea, `Question ${index}`);
      await user.click(screen.getByRole("button", { name: /send/i }));
      await waitFor(() => expect(payloads.length).toBe(index + 1));
      await waitFor(() => expect(screen.getAllByText("ok")).toHaveLength(index + 1));
    }

    const lastPayload = payloads[payloads.length - 1]!.messages;
    expect(lastPayload.length).toBeLessThanOrEqual(LIMITS.MAX_AI_MESSAGES);
    expect(lastPayload[lastPayload.length - 1]).toEqual({ role: "user", content: "Question 11" });
    const totalChars = lastPayload.reduce((sum, message) => sum + message.content.length, 0);
    expect(totalChars).toBeLessThanOrEqual(LIMITS.MAX_TOTAL_AI_CHARS);
    expect(lastPayload[0]?.role).toBe("user");
  });
});
