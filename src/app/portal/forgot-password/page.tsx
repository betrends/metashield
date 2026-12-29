"use client";

// Forgot password: the client enters their email and we email them a link
// to set a new password (/api/auth/forgot-password; it lands on
// /portal/reset-password). The
// answer is the same whether or not an account exists, so the page can't
// be used to find out who has an account.

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AuthCard, Notice } from "@/components/portal/AuthCard";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  // The email typed on the sign-in page, if any (kept out of the address).
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("ms-reset-email");
      // Only readable in the browser, after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setEmail(saved);
    } catch {}
  }, []);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.status === 429) {
        setState("error");
        setError("Wait a minute before asking for another link.");
        return;
      }
      if (res.status === 400) {
        setState("error");
        setError("Check the email address and try again.");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setState("sent");
    } catch {
      setState("error");
      setError("Couldn't send the link. Check your connection and try again.");
    }
  }

  if (state === "sent") {
    return (
      <AuthCard title="Check your email">
        <p className="leading-relaxed">
          If <strong className="text-ink-900">{email.trim()}</strong> has a MetaShield account, we&apos;ve sent it a link to set a new
          password. It can take a minute or two. Check your spam folder too.
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="link mt-5"
        >
          Use a different email
        </button>
        <p className="mt-8 border-t border-ink-200 pt-6">
          <Link href="/portal/login" className="link">
            Back to log in
          </Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter the email you signed up with and we'll send you a link to set a new one.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-2 block font-medium text-ink-900">Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="you@example.com"
          />
        </label>
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <button type="submit" className="btn btn-primary w-full" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send me a reset link"}
        </button>
      </form>
      <p className="mt-8 border-t border-ink-200 pt-6">
        Remembered it?{" "}
        <Link href="/portal/login" className="link">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
