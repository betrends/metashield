"use client";

// Where the reset link from the "Forgot password" email lands. The link's
// token signs the client in (for this one purpose); they choose a new
// password and go on to their dashboard.

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { AuthCard, authInputClass } from "@/components/portal/AuthCard";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      // Only knowable in the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReady("no");
      return;
    }
    // The link's error (expired / already used) comes back in the address.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    if (hash.get("error") || query.get("error")) {
      setReady("no");
      return;
    }
    // Our emailed link: verify its token to sign the client in for the reset.
    const tokenHash = query.get("token_hash");
    if (tokenHash) {
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: "recovery" })
        .then(({ data: v, error: err }) => {
          setReady(!err && v.session ? "yes" : "no");
          // Tidy the address so a refresh doesn't reuse the spent token.
          window.history.replaceState(null, "", "/portal/reset-password");
        })
        .catch(() => setReady("no"));
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) setReady("yes");
    });
    // Give the link a few seconds to sign the client in.
    const timer = window.setTimeout(async () => {
      const { data: s } = await supabase.auth.getSession();
      setReady((r) => (r === "yes" ? r : s.session ? "yes" : "no"));
    }, 4000);
    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("Use at least 6 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setSaving(true);
    try {
      const { error: err } = await createClient().auth.updateUser({ password });
      if (err) {
        setError(
          /different from the old/i.test(err.message)
            ? "Choose a password different from your old one."
            : /session|expired|jwt/i.test(err.message)
              ? "This link has expired. Ask for a new one."
              : "Couldn't save your new password. Please try again.",
        );
        return;
      }
      setDone(true);
      window.setTimeout(() => router.replace("/portal"), 1500);
    } finally {
      setSaving(false);
    }
  }

  if (ready === "checking") {
    return (
      <AuthCard title="Set a new password">
        <p className="text-center text-sm text-ink-500">Checking your link…</p>
      </AuthCard>
    );
  }

  if (ready === "no") {
    return (
      <AuthCard title="This link has expired">
        <p className="text-sm leading-relaxed text-ink-600">
          Reset links work once and expire after about an hour. Ask for a new link and use the newest email.
        </p>
        <Link
          href="/portal/forgot-password"
          className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Send me a new link
        </Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password changed">
        <p className="text-center text-sm text-ink-600">You&apos;re signed in. Taking you to your dashboard…</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set a new password" subtitle="Choose a password you don't use anywhere else.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-ink-700">New password</span>
          <input
            required
            minLength={6}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInputClass}
            placeholder="••••••••"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-ink-700">Type it again</span>
          <input
            required
            minLength={6}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={authInputClass}
            placeholder="••••••••"
          />
        </label>
        {error ? <p className="rounded-xl bg-risk-high-bg px-3.5 py-2.5 text-xs font-medium text-risk-high">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </AuthCard>
  );
}
