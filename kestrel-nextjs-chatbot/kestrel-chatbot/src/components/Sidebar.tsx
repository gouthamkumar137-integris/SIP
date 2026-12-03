"use client";

import React from "react";
import { Plus, MessageSquare, Trash2, X } from "lucide-react";
import { Conversation } from "@/types/chat";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
}

export default function Sidebar({
  conversations,
  activeId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: SidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink-primary/20 transition-opacity md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-stone-border bg-stone-surface transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Chat history"
      >
        {/* Brand header */}
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-xl font-medium tracking-tight text-ink-primary">
              Kestrel
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              AI
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-ink-secondary transition-colors hover:bg-stone-bubble hover:text-ink-primary md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* New chat button */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex w-full items-center gap-2 rounded-lg border border-stone-border bg-white px-3 py-2 text-sm font-medium text-ink-primary shadow-[0_1px_2px_rgba(26,25,23,0.04)] transition-all hover:border-ink-muted/60 hover:bg-paper active:scale-[0.99]"
          >
            <Plus className="h-4 w-4 text-terracotta" />
            <span>New chat</span>
          </button>
        </div>

        {/* History list */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="px-2 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            History
          </p>

          {conversations.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-ink-muted">
              Your conversations will appear here as you chat.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {conversations.map((conv) => {
                const isActive = conv.id === activeId;
                return (
                  <li key={conv.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChat(conv.id);
                        onClose();
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 pr-8 text-left text-[13.5px] transition-colors ${
                        isActive
                          ? "bg-stone-bubble font-medium text-ink-primary"
                          : "text-ink-secondary hover:bg-stone-bubble/60 hover:text-ink-primary"
                      }`}
                    >
                      <MessageSquare
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? "text-terracotta" : "text-ink-muted"
                        }`}
                      />
                      <span className="truncate">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(conv.id);
                      }}
                      className="absolute right-1.5 rounded p-1 text-ink-muted opacity-0 transition-opacity hover:bg-stone-border/60 hover:text-ink-primary group-hover:opacity-100 focus:opacity-100"
                      aria-label={`Delete ${conv.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Subtle footer */}
        <div className="border-t border-stone-border px-4 py-3 text-[11.5px] text-ink-muted">
          Powered by Gemini API
        </div>
      </aside>
    </>
  );
}
