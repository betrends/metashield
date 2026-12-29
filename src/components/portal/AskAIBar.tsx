"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/site/Icon";

/** Quick question box in the top bar; opens the AI assistant with it. */
export function AskAIBar() {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  return (
    <form
      className="relative hidden max-w-md lg:block"
      onSubmit={(e) => {
        e.preventDefault();
        const text = draft.trim();
        setDraft("");
        router.push(text ? `/portal/assistant?q=${encodeURIComponent(text)}` : "/portal/assistant");
      }}
    >
      <Icon name="sparkles" className="absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-brand-600" />
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={500}
        aria-label="Ask the AI assistant"
        placeholder="Ask about your account, a policy, a warning…"
        className="field !min-h-10 !rounded-full !bg-canvas !py-2 !pr-4 !pl-11 text-[0.95rem]"
      />
    </form>
  );
}
