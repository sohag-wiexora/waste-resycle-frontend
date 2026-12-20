"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Loader2, Send, Sparkles, Trash2, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { InlineNotice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { chatWithAssistant } from "@/lib/api";
import { ApiError, getErrorMessage } from "@/lib/api/http";
import { cn } from "@/lib/utils";
import { LIMITS, type AiChatMessage } from "@/types/api";

const SUGGESTIONS = [
  "Which waste categories can I request for pickup?",
  "How is my final pickup fee calculated?",
  "What happens after I pay for a pickup?",
  "How do I cancel a pickup request?",
];

function buildPayload(history: AiChatMessage[]): AiChatMessage[] {
  let messages = [...history];
  if (messages.length > LIMITS.MAX_AI_MESSAGES) {
    messages = messages.slice(messages.length - LIMITS.MAX_AI_MESSAGES);
  }
  const totalChars = (list: AiChatMessage[]) => list.reduce((sum, message) => sum + message.content.length, 0);
  while (messages.length > 1 && totalChars(messages) > LIMITS.MAX_TOTAL_AI_CHARS) {
    messages = messages.slice(1);
  }
  while (messages.length > 1 && messages[0]?.role === "assistant") {
    messages = messages.slice(1);
  }
  return messages;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [model, setModel] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, sending]);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || sending) return;
    if (content.length > LIMITS.MAX_MESSAGE_CHARS) {
      setError(`Messages can be at most ${LIMITS.MAX_MESSAGE_CHARS} characters.`);
      return;
    }
    setError(null);
    setSessionExpired(false);
    const nextHistory: AiChatMessage[] = [...messages, { role: "user", content }];
    const payload = buildPayload(nextHistory);
    setMessages(nextHistory);
    setInput("");
    setSending(true);
    try {
      const result = await chatWithAssistant(payload);
      setModel(result.model);
      setMessages([...nextHistory, { role: "assistant", content: result.reply }]);
    } catch (err) {
      // Roll back the unanswered user message and restore the draft for retry.
      setMessages(messages);
      setInput(content);
      if (err instanceof ApiError && err.status === 401) {
        setSessionExpired(true);
        setError("Your session has expired. Sign in again to continue chatting.");
      } else {
        setError(getErrorMessage(err, "The assistant could not reply. Please try again."));
      }
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="AI helper"
        title="LOOPWISE assistant"
        description="Ask questions about waste categories, pickup steps, fees, payments and recycling. The assistant reads live published categories and service areas from LOOPWISE."
        actions={
          messages.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="border-border bg-white text-forest"
              disabled={sending}
              onClick={() => {
                setMessages([]);
                setError(null);
                setSessionExpired(false);
                setModel(null);
              }}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Clear chat
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_0.9fr]">
        <section
          aria-label="Assistant conversation"
          className="flex h-[min(70vh,640px)] flex-col overflow-hidden rounded-2xl border border-border bg-white"
        >
          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
            {messages.length === 0 && !sending ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-forest text-lime" aria-hidden="true">
                  <Sparkles className="size-6" />
                </span>
                <h2 className="mt-4 font-heading text-lg font-semibold text-forest">How can I help with your recycling?</h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                  Pick a suggested question or type your own below. Answers come from the LOOPWISE AI service.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={sending}
                      onClick={() => void send(suggestion)}
                      className="rounded-full border border-border bg-limestone/60 px-3 py-1.5 text-left text-xs text-carbon transition-colors hover:border-forest/40 hover:bg-limestone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const isUser = message.role === "user";
                return (
                  <div
                    key={`${message.role}-${index}`}
                    className={cn("flex items-start gap-3", isUser && "flex-row-reverse")}
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg",
                        isUser ? "bg-limestone text-forest" : "bg-forest text-lime",
                      )}
                      aria-hidden="true"
                    >
                      {isUser ? <UserRound className="size-4" /> : <Bot className="size-4" />}
                    </span>
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[78%]",
                        isUser
                          ? "rounded-tr-sm bg-forest text-limestone"
                          : "rounded-tl-sm border border-border bg-limestone/60 text-carbon",
                      )}
                    >
                      <span className="sr-only">{isUser ? "You said: " : "Assistant said: "}</span>
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                  </div>
                );
              })
            )}
            {sending && (
              <div className="flex items-start gap-3" role="status">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-forest text-lime" aria-hidden="true">
                  <Bot className="size-4" />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-limestone/60 px-4 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Assistant is thinking…
                </div>
              </div>
            )}
          </div>

          <form
            className="border-t border-border bg-limestone/30 p-3 sm:p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            {error && (
              <div className="mb-3 space-y-1.5">
                <InlineNotice tone="error">{error}</InlineNotice>
                {sessionExpired && (
                  <Link
                    href="/login?next=%2Fassistant"
                    className="inline-block rounded text-sm font-semibold text-forest underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Sign in again
                  </Link>
                )}
              </div>
            )}
            <label htmlFor="assistant-input" className="sr-only">
              Message the assistant
            </label>
            <div className="flex items-end gap-2">
              <Textarea
                ref={inputRef}
                id="assistant-input"
                rows={2}
                maxLength={LIMITS.MAX_MESSAGE_CHARS}
                value={input}
                disabled={sending}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                placeholder="Ask about pickups, prices, payments or recycling…"
                className="min-h-11 flex-1 resize-none border-input bg-white"
              />
              <Button
                type="submit"
                disabled={sending || input.trim().length === 0}
                className="h-11 bg-forest px-4 text-limestone hover:bg-[#1e4a3f]"
              >
                {sending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Send</span>
                <span className="sr-only sm:hidden">Send message</span>
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>Enter to send · Shift+Enter for a new line · {input.length}/{LIMITS.MAX_MESSAGE_CHARS}</span>
              <span>AI answers can be wrong — check your request pages for authoritative status.</span>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-heading text-base font-semibold text-forest">Good to know</h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />
                The assistant can explain services, published categories, fees and how pickup statuses work.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />
                It cannot change your requests, approve pickups, process payments or access other people&apos;s data.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />
                Conversations are capped at {LIMITS.MAX_AI_MESSAGES} messages, so older messages may be dropped from the
                context sent with a new question.
              </li>
            </ul>
          </div>
          {model && (
            <p className="rounded-xl border border-border bg-white px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">
              Answered by {model}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
