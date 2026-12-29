"use client";

// Where the reset link from the "Forgot password" email lands. The link's
// token signs the client in (for this one purpose); they choose a new
// password and go on to their dashboard.

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, Notice } from "@/components/portal/AuthCard";
import { PasswordField } from "@/components/portal/PasswordField";
import { TwoStepForm } from "@/components/portal/TwoStepCode";
import { passwordProblem } from "@/lib/password";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [needsCode, setNeedsCode] = useState(false);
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
          setNeedsCode(!!v.user?.factors?.some((f) => f.status === "verified"));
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
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError("The two passwords don't match.");
    setSaving(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        if (err.code === "insufficient_aal") return setNeedsCode(true);
        setError(
          err.code === "weak_password"
            ? "That password has appeared in a data leak. Choose another."
            : /different from the old/i.test(err.message)
            ? "Choose a password different from your old one."
            : /session|expired|jwt/i.test(err.message)
              ? "This link has expired. Ask for a new one."
              : "Couldn't save your new password. Please try again.",
        );
        return;
      }
      // Anyone else who was signed in has to log in again.
      await supabase.auth.signOut({ scope: "others" });
      setDone(true);
      const team = await fetch("/api/admin/me")
        .then((r) => r.json())
        .catch(() => null);
      window.setTimeout(() => router.replace(team?.role ? "/admin" : "/portal"), 1200);
    } finally {
      setSaving(false);
    }
  }

  if (ready === "checking") {
    return (
      <AuthCard title="Set a new password">
        <p>Checking your link…</p>
      </AuthCard>
    );
  }

  if (ready === "no") {
    return (
      <AuthCard title="This link has expired">
        <p className="leading-relaxed">
          Reset links work once and expire after about an hour. Ask for a new link and use the newest email.
        </p>
        <Link
          href="/portal/forgot-password"
          className="btn btn-primary mt-6 w-full"
        >
          Send me a new link
        </Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password changed">
        <p>You&apos;re signed in. Taking you to your dashboard…</p>
      </AuthCard>
    );
  }

  if (needsCode) {
    return (
      <AuthCard title="Enter your code" subtitle="Two-step sign-in is on for this account, so we need the code from your authenticator app first.">
        <TwoStepForm onDone={() => setNeedsCode(false)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set a new password" subtitle="Choose one you don't use anywhere else.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordField label="New password" value={password} onChange={setPassword} meter />
        <PasswordField label="Type it again" value={confirm} onChange={setConfirm} />
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <button type="submit" className="btn btn-primary w-full" disabled={saving}>
          {saving ? "Saving…" : "Save password"}
        </button>
      </form>
    </AuthCard>
  );
}
