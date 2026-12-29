"use client";

// Password, two-step sign-in and other devices. The same for clients,
// agents, support users and the admin.

import { useCallback, useEffect, useState } from "react";
import { Notice } from "@/components/portal/AuthCard";
import { PasswordField } from "@/components/portal/PasswordField";
import { CodeInput, verifyTwoStep } from "@/components/portal/TwoStepCode";
import { Icon } from "@/components/site/Icon";
import { createClient } from "@/lib/supabase/client";

const FAILED = "Something went wrong. Please try again.";

export function SecuritySettings({ staff = false, onTwoStepChange }: { staff?: boolean; onTwoStepChange?: (on: boolean) => void }) {
  return (
    <>
      <TwoStep staff={staff} onChange={onTwoStepChange} />
      <ChangePassword />
      <OtherDevices />
    </>
  );
}

function TwoStep({ staff, onChange }: { staff: boolean; onChange?: (on: boolean) => void }) {
  const [factorId, setFactorId] = useState<string | null | "loading" | "failed">("loading");
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await createClient().auth.mfa.listFactors();
    setFactorId(err ? "failed" : (data.totp[0]?.id ?? null));
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function run(work: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    setError(await work().catch(() => FAILED));
    setBusy(false);
  }

  const begin = () =>
    run(async () => {
      const { mfa } = createClient().auth;
      // Clear any set-up that was started and never finished.
      const { data: list } = await mfa.listFactors();
      for (const f of list?.all ?? []) if (f.status === "unverified") await mfa.unenroll({ factorId: f.id });
      const { data, error: err } = await mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app", issuer: "MetaShield" });
      if (err || !data) return err?.code === "mfa_totp_enroll_not_enabled" ? "Two-step sign-in isn't switched on for MetaShield yet." : FAILED;
      setCode("");
      setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
      return null;
    });

  const confirm = () =>
    run(async () => {
      const { error: err } = await createClient().auth.mfa.challengeAndVerify({ factorId: setup!.id, code });
      setCode("");
      if (err) return "That code isn't right. Use the newest one in your app.";
      setFactorId(setup!.id);
      setSetup(null);
      onChange?.(true);
      return null;
    });

  const turnOff = () =>
    run(async () => {
      const wrong = await verifyTwoStep(code);
      setCode("");
      if (wrong) return wrong;
      const { error: err } = await createClient().auth.mfa.unenroll({ factorId: factorId as string });
      if (err) return FAILED;
      setFactorId(null);
      setTurningOff(false);
      onChange?.(false);
      return null;
    });

  const on = !!factorId && factorId !== "loading" && factorId !== "failed";
  return (
    <section className="dash-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-900">Two-step sign-in</h2>
        {factorId === "loading" || factorId === "failed" ? null : (
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${on ? "bg-risk-low-bg text-risk-low" : "bg-risk-medium-bg text-risk-medium"}`}>
            <Icon name={on ? "check" : "alert"} className="h-4 w-4" />
            {on ? "On" : "Off"}
          </span>
        )}
      </div>
      <p className="mt-1.5 max-w-xl text-ink-600">
        {staff ? "Your login opens client data, so protect it with more than a password." : "Even if someone learns your password, they can't get in without your phone."}
      </p>

      {factorId === "failed" ? (
        <div className="mt-4">
          <Notice tone="bad">We couldn&apos;t check this. Reload the page.</Notice>
        </div>
      ) : null}
      {factorId === null && !setup ? (
        <button type="button" onClick={begin} disabled={busy} className="btn btn-primary mt-5">
          {busy ? "One moment…" : "Turn on"}
        </button>
      ) : null}
      {setup ? (
        <form
          className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr]"
          onSubmit={(e) => {
            e.preventDefault();
            void confirm();
          }}
        >
          <div>
            {/* The QR code needs a white background to scan, in dark mode too. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR code for your authenticator app" width={176} height={176} className="rounded-2xl border border-ink-100 bg-[#fff] p-2" />
          </div>
          <div className="space-y-4">
            <p>
              Scan this with Google Authenticator, Microsoft Authenticator or your password manager, then type the code it shows. On this phone? Add this key by hand:
            </p>
            <p className="rounded-xl bg-ink-50 px-3 py-2 font-mono text-sm break-all text-ink-900 select-all">{setup.secret}</p>
            <CodeInput value={code} onChange={setCode} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy || code.length !== 6} className="btn btn-primary">
                {busy ? "Checking…" : "Turn on"}
              </button>
              <button type="button" onClick={() => setSetup(null)} className="btn btn-quiet">
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : null}
      {on && !turningOff ? (
        <button type="button" onClick={() => setTurningOff(true)} className="btn btn-quiet mt-5">
          Turn off
        </button>
      ) : null}
      {on && turningOff ? (
        <form
          className="mt-5 max-w-xs space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void turnOff();
          }}
        >
          <CodeInput value={code} onChange={setCode} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy || code.length !== 6} className="btn btn-danger">
              {busy ? "Checking…" : "Turn off"}
            </button>
            <button type="button" onClick={() => setTurningOff(false)} className="btn btn-quiet">
              Keep it on
            </button>
          </div>
        </form>
      ) : null}
      {error ? (
        <div className="mt-4">
          <Notice tone="bad">{error}</Notice>
        </div>
      ) : null}
    </section>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  return (
    <section className="dash-card">
      <h2 className="text-lg font-semibold text-ink-900">Password</h2>
      <p className="mt-1.5 text-ink-600">Changing it signs out every other device.</p>
      <form
        className="mt-5 max-w-md space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setResult(null);
          try {
            const res = await fetch("/api/auth/change-password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ current, next }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
              setCurrent("");
              setNext("");
              setResult({ tone: "good", text: "Password changed." });
            } else setResult({ tone: "bad", text: res.status === 429 ? "Too many tries. Wait 15 minutes." : (data.message ?? FAILED) });
          } catch {
            setResult({ tone: "bad", text: "We couldn't connect. Check your internet and try again." });
          }
          setBusy(false);
        }}
      >
        <PasswordField label="Current password" value={current} onChange={setCurrent} />
        <PasswordField label="New password" value={next} onChange={setNext} meter />
        {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
        <button type="submit" disabled={busy || !current || !next} className="btn btn-primary">
          {busy ? "Saving…" : "Change password"}
        </button>
      </form>
    </section>
  );
}

function OtherDevices() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  return (
    <section className="dash-card">
      <h2 className="text-lg font-semibold text-ink-900">Other devices</h2>
      <p className="mt-1.5 text-ink-600">Lost a phone, or used someone else&apos;s? Sign out everywhere except here.</p>
      <button
        type="button"
        disabled={state === "busy" || state === "done"}
        className="btn btn-quiet mt-5"
        onClick={async () => {
          setState("busy");
          const { error } = await createClient().auth.signOut({ scope: "others" });
          setState(error ? "failed" : "done");
        }}
      >
        <Icon name="device" className="h-4.5 w-4.5" />
        {state === "busy" ? "Signing out…" : state === "done" ? "Other devices signed out" : "Sign out other devices"}
      </button>
      {state === "failed" ? (
        <div className="mt-4">
          <Notice tone="bad">{FAILED}</Notice>
        </div>
      ) : null}
    </section>
  );
}
