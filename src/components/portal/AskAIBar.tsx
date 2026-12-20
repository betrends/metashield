"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function AskAIBar() {
  const router = useRouter();
  const pathname = usePathname();
  const [draft, setDraft] = useState("");
  // The assistant page has its own chat box.
  if (pathname?.startsWith("/portal/assistant")) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    router.push(text ? `/portal/assistant?q=${encodeURIComponent(text)}` : "/portal/assistant");
  }

  return (
    <>
    {/* Phones: a small round button, so the bar doesn't cover the page */}
    <Link
      href="/portal/assistant"
      aria-label="Ask the AI Account Assistant"
      className="fixed right-4 z-40 flex items-center gap-2 rounded-full bg-[#14275f] py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-lg shadow-ink-900/25 ring-1 ring-white/10 sm:hidden"
      style={{ bottom: "max(1rem, calc(env(safe-area-inset-bottom) + 0.5rem))" }}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#3b74ff] to-[#2557e6] text-[11px] font-extrabold tracking-widest">
        AI
      </span>
      Ask AI
    </Link>
    <div className="portal-nav fixed inset-x-0 bottom-0 z-40 hidden border-t border-ink-100 sm:block">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-8">
        {/* Icon + label */}
        <div className="hidden items-center gap-2 sm:flex">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#3b74ff] to-[#2557e6] text-[11px] font-extrabold tracking-widest text-white">
            AI
          </span>
          <p className="whitespace-nowrap text-xs font-semibold text-ink-700">AI Account Assistant</p>
        </div>

        {/* Divider */}
        <div className="hidden h-5 w-px bg-ink-200 sm:block" />

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about your account health, policies, recovery…"
            className="h-10 w-full flex-1 rounded-xl border border-ink-200 px-4 text-sm outline-none focus:border-brand-400"
          />
          <button
            type="submit"
            aria-label="Ask the AI Account Assistant"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition-opacity hover:opacity-90"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12h16M13 5l7 7-7 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
      </div>
    </div>
    </>
  );
}
