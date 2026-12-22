"use client";

// Forgot password: the client enters their email and we email them a link
// to set a new password (/api/auth/forgot-password; it lands on
// /portal/reset-password). The
// answer is the same whether or not an account exists, so the page can't
// be used to find out who has an account.

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { AuthCard, authInputClass } from "@/components/portal/AuthCard";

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
        setError("Please wait a minute before asking for another link.");
        return;
      }
      if (res.status === 400) {
        setState("error");
        setError("Check the email address and try again.");
        return;
      }
      setState("sent");
    } catch {
      setState("error");
      setError("Couldn't send the link. Check your connection and try again.");
    }
  }

  if (state === "sent") {
    return (
      <AuthCard title="Check your email">
        <p className="text-sm leading-relaxed text-ink-600">
          If <strong className="text-ink-900">{email.trim()}</strong> has a MetaShield account, we&apos;ve sent it a link to set a new
          password. It can take a minute or two. Check your spam folder too.
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-5 text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          Use a different email
        </button>
        <p className="mt-6 border-t border-ink-100 pt-4 text-center text-sm">
          <Link href="/portal/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Back to sign in
          </Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter the email you signed up with and we'll send you a link to set a new one.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-ink-700">Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
            placeholder="you@example.com"
          />
        </label>
        {error ? <p className="rounded-xl bg-risk-high-bg px-3.5 py-2.5 text-xs font-medium text-risk-high">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send me a reset link"}
        </Button>
      </form>
      <p className="mt-6 border-t border-ink-100 pt-4 text-center text-sm text-ink-500">
        Remembered it?{" "}
        <Link href="/portal/login" className="font-semibold text-brand-700 hover:text-brand-800">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
