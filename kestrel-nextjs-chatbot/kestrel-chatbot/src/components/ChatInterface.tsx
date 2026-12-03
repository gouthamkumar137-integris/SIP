"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Menu,
  AlertCircle,
  RotateCcw,
  Plus,
} from "lucide-react";
import { Conversation, Message } from "@/types/chat";
import Sidebar from "./Sidebar";
import MarkdownRenderer from "./MarkdownRenderer";

const STORAGE_KEY = "kestrel_chat_history_v1";

const STARTER_PROMPTS = [
  {
    label: "Explain like I'm 5",
    prompt: "Explain how GPS satellites know where I am, like I'm 5.",
  },
  {
    label: "Real-world examples",
    prompt: "How does compound interest work? Give me 2 real-world examples.",
  },
  {
    label: "Short summary",
    prompt: "Give me a short summary of why the Roman Empire fell.",
  },
  {
    label: "Ask anything",
    prompt: "Compare REST and GraphQL for a small web startup.",
  },
];

const FOLLOW_UP_ACTIONS = [
  "Explain that like I'm 5",
  "Give a real-world example",
  "Summarize that in 3 bullets",
];

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\s+/g, " ");
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned;
}

export default function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load saved chat history from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Conversation[];
        if (Array.isArray(parsed)) {
          setConversations(parsed);
        }
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist chat history
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore storage write errors
    }
  }, [conversations, hydrated]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) || null;
  const messages = activeConversation?.messages || [];

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading, error]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleNewChat = () => {
    setActiveId(null);
    setError(null);
    setInput("");
    textareaRef.current?.focus();
  };

  const handleSelectChat = (id: string) => {
    setActiveId(id);
    setError(null);
  };

  const handleDeleteChat = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setError(null);
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    setError(null);
    if (!textOverride) {
      setInput("");
    }

    const userMessage: Message = {
      id: createId(),
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };

    let targetId = activeId;
    let updatedHistory: Message[] = [];

    if (!targetId) {
      const newConvId = createId();
      const newConv: Conversation = {
        id: newConvId,
        title: buildTitle(trimmed),
        messages: [userMessage],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      targetId = newConvId;
      updatedHistory = [userMessage];
      setActiveId(newConvId);
      setConversations((prev) => [newConv, ...prev]);
    } else {
      const existing = conversations.find((c) => c.id === targetId);
      updatedHistory = [...(existing?.messages || []), userMessage];
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                messages: updatedHistory,
                updatedAt: Date.now(),
              }
            : conv
        )
      );
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || `Request failed with status ${response.status}`
        );
      }

      const assistantMessage: Message = {
        id: createId(),
        role: "assistant",
        content: data.reply,
        createdAt: Date.now(),
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                messages: [...conv.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            : conv
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while contacting the AI provider."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!activeConversation || isLoading) return;
    const history = activeConversation.messages;
    if (history.length === 0) return;

    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.error || `Request failed with status ${response.status}`
        );
      }

      const assistantMessage: Message = {
        id: createId(),
        role: "assistant",
        content: data.reply,
        createdAt: Date.now(),
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                messages: [...conv.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            : conv
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while retrying."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const lastMessage = messages[messages.length - 1];
  const showFollowUps =
    !isLoading &&
    !error &&
    lastMessage?.role === "assistant";

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-paper text-ink-primary">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-stone-border/70 px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-ink-secondary transition-colors hover:bg-stone-bubble hover:text-ink-primary md:hidden"
              aria-label="Open chat history"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-sm font-medium text-ink-secondary">
              {activeConversation ? activeConversation.title : "New conversation"}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-stone-bubble hover:text-ink-primary md:hidden"
          >
            <Plus className="h-3.5 w-3.5 text-terracotta" />
            <span>New</span>
          </button>
        </header>

        {/* Scrollable message area */}
        <main className="flex-1 overflow-y-auto px-4 md:px-6">
          <div className="mx-auto flex min-h-full max-w-[720px] flex-col">
            {messages.length === 0 ? (
              <div className="my-auto py-12">
                <p className="mb-2 text-xs font-medium uppercase tracking-widest text-terracotta">
                  Kestrel Assistant
                </p>
                <h2 className="mb-3 font-serif text-3xl font-normal tracking-tight text-ink-primary sm:text-4xl">
                  What would you like to explore?
                </h2>
                <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-ink-secondary">
                  Ask anything, simplify complex ideas, request real-world
                  examples, or distill long topics into short summaries.
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="group flex flex-col items-start rounded-lg border border-stone-border bg-white px-4 py-3 text-left transition-all hover:border-ink-muted/70 hover:bg-stone-surface/50"
                    >
                      <span className="mb-1 text-xs font-semibold uppercase tracking-wider text-terracotta">
                        {item.label}
                      </span>
                      <span className="text-[13.5px] leading-snug text-ink-secondary group-hover:text-ink-primary">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-7 py-8">
                {messages.map((msg) =>
                  msg.role === "user" ? (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-lg border border-stone-border bg-stone-bubble px-4 py-2.5 text-[15px] leading-relaxed text-ink-primary">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full bg-terracotta" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                          Kestrel
                        </span>
                      </div>
                      <div className="pl-4">
                        <MarkdownRenderer content={msg.content} />
                      </div>
                    </div>
                  )
                )}

                {/* Quick follow-up chips */}
                {showFollowUps && (
                  <div className="flex flex-wrap gap-2 pl-4">
                    {FOLLOW_UP_ACTIONS.map((action) => (
                      <button
                        key={action}
                        type="button"
                        onClick={() => sendMessage(action)}
                        className="rounded-md border border-stone-border bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-terracotta/50 hover:text-ink-primary"
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                )}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="space-y-1.5" aria-live="polite">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2 w-2 rounded-full bg-terracotta" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                        Kestrel
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pl-4 py-2">
                      <span className="dot-pulse-1 h-1.5 w-1.5 rounded-full bg-ink-secondary" />
                      <span className="dot-pulse-2 h-1.5 w-1.5 rounded-full bg-ink-secondary" />
                      <span className="dot-pulse-3 h-1.5 w-1.5 rounded-full bg-ink-secondary" />
                    </div>
                  </div>
                )}

                {/* Error state */}
                {error && (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-lg border border-terracotta/35 bg-terracotta-soft/60 px-4 py-3 text-sm text-ink-primary sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
                      <span className="leading-snug">{error}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-terracotta/40 bg-white px-3 py-1.5 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta hover:text-white sm:self-auto"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* Bottom input composer */}
        <footer className="shrink-0 bg-paper px-4 pb-5 pt-2 md:px-6">
          <div className="mx-auto max-w-[720px]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-end gap-2 rounded-xl border border-stone-border bg-white p-2 shadow-[0_2px_10px_rgba(26,25,23,0.04)] transition-colors focus-within:border-ink-muted"
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything, or request an ELI5, example, or summary..."
                rows={1}
                disabled={isLoading}
                className="max-h-[180px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] leading-relaxed text-ink-primary placeholder:text-ink-muted focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-terracotta text-white transition-all hover:bg-terracotta-hover disabled:cursor-not-allowed disabled:bg-stone-border disabled:text-ink-muted"
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-2 text-center text-[11.5px] text-ink-muted">
              Press Enter to send, Shift + Enter for a new line.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
