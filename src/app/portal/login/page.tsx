"use client";

// Log in and sign up. Passwords go to our own server (/api/auth/...), which
// limits guessing; people with two-step sign-in are then asked for a code.

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, Notice } from "@/components/portal/AuthCard";
import { PasswordField } from "@/components/portal/PasswordField";
import { TwoStepForm } from "@/components/portal/TwoStepCode";
import { PlatformMark } from "@/components/site/PlatformMark";
import { passwordProblem } from "@/lib/password";
import { isPlanId } from "@/lib/portal/billing";
import { migratePendingLocalRecords } from "@/lib/portal/data";
import { payAfterSignInPath, takePendingPackage } from "@/lib/portal/start-package";
import { whatsappLink } from "@/lib/site-config";
import { createClient } from "@/lib/supabase/client";

type Staff = "admin" | "agent" | "support" | null;

const OFFLINE = "We couldn't connect. Check your internet and try again. If you use a VPN or data saver, turn it off for this site.";
const TOO_MANY = "Too many tries. Wait 15 minutes, or reset your password.";

// Only our own pages, never another website.
function safeNext(next: string | null): string | null {
  if (!next || next.startsWith("//") || next.includes("\\")) return null;
  return /^\/(admin|portal)(\/|$|\?)/.test(next) && !next.startsWith("/portal/login") ? next : null;
}

// After signing in, land wherever is most useful: the page they came from,
// the team's dashboard, the package they picked, or what they just checked.
async function landingPath(next: string | null, staff: Staff | undefined): Promise<string> {
  if (next && (next.startsWith("/portal") || staff !== null)) return next;
  let role = staff;
  if (role === undefined) {
    const res = await fetch("/api/admin/me").catch(() => null);
    role = res?.ok ? ((await res.json()).role?.type ?? null) : null;
  }
  if (role) return next ?? (role === "agent" ? "/admin/agent-dashboard" : "/admin");

  const { accountId, caseId, checkedHandle } = await migratePendingLocalRecords();
  const pending = takePendingPackage();
  if (pending && isPlanId(pending)) return payAfterSignInPath(pending);
  if (accountId) return `/portal/accounts/${accountId}`;
  // Checked an account, then signed up: protected automatically once they pay.
  if (checkedHandle) return `/portal/billing?checked=${encodeURIComponent(checkedHandle)}`;
  return caseId ? `/portal/cases/${caseId}` : "/portal";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const forTeam = next?.startsWith("/admin") ?? false;
  const prefillEmail = params.get("email") ?? "";
  const confirmed = params.get("confirmed") === "1";

  const [mode, setMode] = useState<"in" | "up">(!forTeam && !confirmed && (params.get("mode") === "sign-up" || prefillEmail) ? "up" : "in");
  const [step, setStep] = useState<"form" | "code" | "email">(params.get("step") === "code" ? "code" : "form");
  const [name, setName] = useState(params.get("name") ?? "");
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<React.ReactNode>(null);
  const [notice, setNotice] = useState<string | null>(confirmed ? "Your email is confirmed. Log in to continue." : null);
  const [resent, setResent] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  // Name and email typed in the account health check (HealthCheckWizard).
  useEffect(() => {
    if (prefillEmail) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem("ms-signup-prefill") ?? "null");
      if (!saved) return;
      sessionStorage.removeItem("ms-signup-prefill");
      // Only readable in the browser, after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (typeof saved.name === "string") setName((n) => n || saved.name);
      if (typeof saved.email === "string") setEmail((v) => v || saved.email);
    } catch {
      // Nothing saved, or storage blocked.
    }
  }, [prefillEmail]);

  // An expired or used confirmation link comes back with the error in the
  // address, after a #.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (!hash.get("error_code") && !hash.get("error")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice(null);
    setError("That link has expired or was already used. Try logging in. If your email isn't confirmed yet, we'll send a new link.");
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);

  async function go(staff?: Staff) {
    const path = await landingPath(next, staff);
    router.push(path);
    router.refresh();
  }

  async function resend() {
    setResent("sending");
    const { error: failed } = await createClient().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/portal/login?confirmed=1` },
    });
    setResent(failed ? "failed" : "sent");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === "up") {
      const problem = passwordProblem(password, email);
      if (problem) return setError(problem);
    }
    setBusy(true);
    try {
      const res = await fetch(mode === "up" ? "/api/auth/sign-up" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (mode === "up" && !data.signedIn) setStep("email");
        else if (data.twoStep) setStep("code");
        else await go(mode === "up" ? null : (data.staff ?? null));
      } else if (res.status === 429) setError(TOO_MANY);
      else if (data.error === "email_not_confirmed") setStep("email");
      else if (data.error === "invalid_credentials") setError("That email and password don't match. Check both, or reset your password.");
      else setError(data.message ?? "Something went wrong on our side. Please try again in a minute.");
    } catch {
      setError(OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  if (step === "code") {
    return (
      <AuthCard title="Enter your code" subtitle="Open your authenticator app and type the code for MetaShield.">
        <TwoStepForm onDone={() => go()} />
        <button
          type="button"
          className="link mt-6"
          onClick={async () => {
            await createClient().auth.signOut({ scope: "local" });
            setPassword("");
            setStep("form");
          }}
        >
          Use a different account
        </button>
        <p className="mt-4">
          Lost your phone?{" "}
          <a href={whatsappLink("Hello MetaShield, I can't get my two-step sign-in code.")} target="_blank" rel="noopener noreferrer" className="link">
            Message us
          </a>
        </p>
      </AuthCard>
    );
  }

  if (step === "email") {
    return (
      <AuthCard
        title="Check your email"
        subtitle={
          <>
            If <strong className="font-semibold break-words text-ink-900">{email}</strong> is new to MetaShield, there&apos;s a link waiting to confirm it.
            Already have an account? Just log in.
          </>
        }
      >
        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={() => {
            setMode("in");
            setPassword("");
            setStep("form");
          }}
        >
          Go to log in
        </button>
        <button type="button" onClick={resend} disabled={resent === "sending" || resent === "sent"} className="btn btn-quiet mt-3 w-full">
          {resent === "sending" ? "Sending…" : resent === "sent" ? "Sent. Check spam too" : "Send the link again"}
        </button>
        {resent === "failed" ? (
          <div className="mt-4">
            <Notice tone="bad">We couldn&apos;t send it. Wait a minute and try again.</Notice>
          </div>
        ) : null}
      </AuthCard>
    );
  }

  const up = mode === "up";
  return (
    <AuthCard
      title={forTeam ? "Team log in" : up ? "Create your account" : "Welcome back"}
      subtitle={
        forTeam ? "For MetaShield staff." : up ? "Free to join. Check an account, get protected, or follow a recovery." : "Your accounts, cases and messages in one place."
      }
    >
      {forTeam ? null : (
        <div className="mb-7 grid grid-cols-2 rounded-full bg-ink-100 p-1" role="group" aria-label="Log in or sign up">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`min-h-11 rounded-full font-semibold transition-colors ${mode === m ? "bg-surface text-ink-900 shadow-(--shadow-soft)" : "text-ink-600 hover:text-ink-900"}`}
            >
              {m === "in" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="space-y-5">
        {up ? (
          <label className="block">
            <span className="mb-2 block font-medium text-ink-900">Full name</span>
            <input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
          </label>
        ) : null}
        <label className="block">
          <span className="mb-2 block font-medium text-ink-900">Email</span>
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="you@example.com"
          />
        </label>
        <PasswordField
          key={mode}
          label={up ? "Create a password" : "Password"}
          value={password}
          onChange={setPassword}
          meter={up}
          email={email}
          aside={
            up ? null : (
              <Link
                href="/portal/forgot-password"
                className="link text-sm"
                onClick={() => {
                  try {
                    if (email) sessionStorage.setItem("ms-reset-email", email);
                  } catch {}
                }}
              >
                Forgot password?
              </Link>
            )
          }
        />
        {notice ? <Notice tone="good">{notice}</Notice> : null}
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "One moment…" : up ? "Create account" : "Log in"}
        </button>
      </form>
      {up ? (
        <p className="mt-5 text-sm">
          By signing up you agree to our{" "}
          <Link href="/terms" className="link">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="link">
            privacy policy
          </Link>
          .
        </p>
      ) : null}
      {forTeam ? null : (
        <a
          href={whatsappLink("Hello MetaShield, I need urgent help with my account.")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 flex items-center gap-3 border-t border-ink-200 pt-6 font-medium text-ink-900 hover:text-brand-700"
        >
          <PlatformMark name="whatsapp" className="h-5 w-5 text-signal-600" />
          Emergency? Talk to a person on WhatsApp
        </a>
      )}
    </AuthCard>
  );
}

export default function PortalLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
