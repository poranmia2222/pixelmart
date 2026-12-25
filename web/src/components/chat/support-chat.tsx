"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Loader2, MessageCircle, RotateCcw, Send, Trash2, X } from "lucide-react";
import { useSession } from "@/lib/auth-client";

type ChatRole = "user" | "model";

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt?: string;
  pending?: boolean;
  error?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const SUGGESTED_QUESTIONS = [
  "How can I purchase a digital product?",
  "How do I become a seller?",
  "Where can I find my orders?",
  "My payment is still pending. What should I do?",
  "How can I download my purchased products?",
];

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "model",
  content:
    "Hi! Welcome to PixelMart. 👋 I'm your AI shopping assistant. How can I help you today?",
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SupportChat() {
  const { data: session, isPending: sessionLoading } = useSession();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isSignedIn = Boolean(session?.user);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open || !isSignedIn || historyLoaded) return;

    const loadHistory = async () => {
      try {
        setLoadError(null);
        const res = await fetch(`${API_URL}/api/v1/chat/history`, {
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        if (res.status === 401) {
          setHistoryLoaded(true);
          return;
        }
        const payload = (await res.json()) as {
          success?: boolean;
          data?: { messages?: Array<{ role: ChatRole; content: string; createdAt?: string }> };
        };
        const historyMessages = payload.data?.messages;
        if (res.ok && payload.success && Array.isArray(historyMessages) && historyMessages.length > 0) {
          setMessages(
            historyMessages.map((m) => ({
              id: makeId(),
              role: m.role,
              content: m.content,
              createdAt: m.createdAt,
            }))
          );
        }
      } catch {
        // Keep welcome message; history is a convenience.
      } finally {
        setHistoryLoaded(true);
      }
    };

    void loadHistory();
  }, [open, isSignedIn, historyLoaded]);

  const sendMessage = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;

    if (!isSignedIn) {
      setLoadError("Please sign in to use AI support for your account and orders.");
      return;
    }

    setLoadError(null);
    setLastFailedMessage(null);
    setInput("");
    const userMessage: ChatMessage = { id: makeId(), role: "user", content: message };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/chat/message`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message }),
      });

      const payload = (await res.json().catch(() => null)) as
        | { success?: boolean; data?: { reply?: string }; message?: string }
        | null;

      if (!res.ok || !payload?.success || !payload.data?.reply) {
        const errMsg =
          payload?.message ||
          (res.status === 401
            ? "Please sign in to use AI support."
            : res.status === 429
              ? "You're sending messages too quickly. Please wait a moment and try again."
              : "I couldn't get a response right now. Please try again.");
        throw new Error(errMsg);
      }

      const reply = payload.data?.reply;
      if (!reply) {
        throw new Error("I couldn't get a response right now. Please try again.");
      }
      setMessages((prev) => [...prev, { id: makeId(), role: "model", content: reply }]);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      setLoadError(errMsg);
      setLastFailedMessage(message);
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "model",
          content: "Sorry, I couldn't respond right now. Please try again.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage(input);
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      await sendMessage(input);
    }
  };

  const handleClear = async () => {
    if (!isSignedIn) {
      setMessages([WELCOME_MESSAGE]);
      setLoadError(null);
      return;
    }
    try {
      await fetch(`${API_URL}/api/v1/chat/history`, {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // Local clear still gives the user a reset.
    }
    setMessages([WELCOME_MESSAGE]);
    setLoadError(null);
    setLastFailedMessage(null);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <div
          className="mb-3 flex h-[min(70vh,680px)] w-[min(calc(100vw-2rem),24rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
          role="dialog"
          aria-label="PixelMart AI support chat"
        >
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-950 px-4 py-3 text-white dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-full bg-white/10">
                <Bot className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">PixelMart AI Support</p>
                <p className="mt-1 text-xs text-zinc-300">Friendly help for shopping & orders</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleClear()}
                className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Clear chat"
                title="Clear chat"
              >
                <Trash2 className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Close chat"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-zinc-50 px-4 py-4 dark:bg-zinc-950">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                    msg.role === "user"
                      ? "rounded-br-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : msg.error
                        ? "rounded-bl-md border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
                        : "rounded-bl-md border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <Loader2 className="size-4 animate-spin" />
                  PixelMart AI is typing...
                </div>
              </div>
            )}

            {!loading && messages.length <= 2 && (
              <div className="pt-1">
                <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Suggested questions</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-left text-xs text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
            {!sessionLoading && !isSignedIn && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                Sign in to get help with your own orders and account.{" "}
                <Link href="/login" className="font-semibold underline underline-offset-2">
                  Sign in
                </Link>
              </div>
            )}

            {loadError && (
              <div className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                <span>{loadError}</span>
                {lastFailedMessage && isSignedIn && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedMessage)}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-2"
                  >
                    <RotateCcw className="size-3" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-end gap-2">
              <label htmlFor="pixelmart-support-message" className="sr-only">
                Message PixelMart support
              </label>
              <textarea
                id="pixelmart-support-message"
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about products, orders, or payments..."
                rows={1}
                maxLength={1000}
                className="min-h-[44px] max-h-32 flex-1 resize-y rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-500 dark:focus:ring-zinc-800"
              />
              <button
                type="submit"
                disabled={loading || !input.trim() || !isSignedIn}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                aria-label="Send message"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              </button>
            </form>
            <p className="mt-2 text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
              AI can make mistakes. For account-specific help, contact{" "}
              <Link href="/contact" className="underline underline-offset-2">
                support
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ml-auto flex size-14 items-center justify-center rounded-full bg-zinc-950 text-white shadow-lg transition hover:scale-105 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
        aria-label={open ? "Close support chat" : "Open support chat"}
        aria-expanded={open}
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
