"use client";

// Asks for the 6-digit code from the person's authenticator app.

import { useState } from "react";
import { Notice } from "@/components/portal/AuthCard";
import { createClient } from "@/lib/supabase/client";

export async function verifyTwoStep(code: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  const factor = data?.totp?.[0];
  if (error || !factor) return "Your sign-in has expired. Log in again.";
  const { error: wrong } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (!wrong) return null;
  return wrong.status === 429 ? "Too many tries. Wait a few minutes and try again." : "That code isn't right. Use the newest one in your app.";
}

export function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block font-medium text-ink-900">6-digit code</span>
      <input
        required
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className="field t-num !text-center !text-2xl !tracking-[0.4em]"
      />
    </label>
  );
}

export function TwoStepForm({ onDone }: { onDone: () => void | Promise<void> }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const problem = await verifyTwoStep(code).catch(() => "We couldn't connect. Check your internet and try again.");
        if (problem) {
          setError(problem);
          setCode("");
        } else await onDone();
        setBusy(false);
      }}
    >
      <CodeInput value={code} onChange={setCode} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <button type="submit" disabled={busy || code.length !== 6} className="btn btn-primary w-full">
        {busy ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}
