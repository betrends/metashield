"use client";

import { useEffect, useState } from "react";
import { useStaffRole } from "@/components/admin/AdminShell";
import { BrandLoader } from "@/components/BrandLoader";
import { SecuritySettings } from "@/components/dash/SecuritySettings";
import { Toggle } from "@/components/dash/Toggle";
import { Notice } from "@/components/portal/AuthCard";
import { Icon } from "@/components/site/Icon";
import { bankDetails } from "@/lib/portal/bank-details";
import { FOLLOWER_RANGES, formatNaira } from "@/lib/portal/case-fees";
import type { AppSettings } from "@/lib/server/settings";

type Loaded = { settings: AppSettings; ready: boolean; adminEmail: string; twoStep: boolean; services: { name: string; ok: boolean; help: string }[] };

export default function AdminSettingsPage() {
  const role = useStaffRole();
  const locked = role?.mfa.setupRequired ?? false;
  const [data, setData] = useState<Loaded | null | "failed">(null);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (locked) return;
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Loaded) => {
        setData(d);
        setNotice(d.settings.portalNotice);
      })
      .catch(() => setData("failed"));
  }, [locked]);

  async function save(change: Partial<AppSettings>) {
    setBusy(true);
    setResult(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok) {
      setData((prev) => (prev && prev !== "failed" ? { ...prev, settings: d.settings } : prev));
      setResult({ tone: "good", text: "Saved." });
    } else setResult({ tone: "bad", text: d?.message ?? "Couldn't save. Please try again." });
    setBusy(false);
  }

  if (locked) {
    return (
      <div className="max-w-3xl space-y-5">
        <h1 className="dash-title">Settings</h1>
        <Notice tone="bad">Two-step sign-in is required for the team. Turn it on below to open the dashboard.</Notice>
        <SecuritySettings staff onTwoStepChange={() => window.location.reload()} />
      </div>
    );
  }
  if (!data) return <BrandLoader size="page" label="Loading settings…" />;
  if (data === "failed") return <Notice tone="bad">Couldn&apos;t load the settings. Reload the page.</Notice>;

  const s = data.settings;
  const off = busy || !data.ready;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="dash-title">Settings</h1>
        <p className="mt-1 text-ink-600">Signed in as {data.adminEmail}</p>
      </div>
      {data.ready ? null : <Notice tone="bad">Run database update 029 in Supabase to turn these settings on.</Notice>}
      {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}

      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <div className="space-y-5">
          <section className="dash-card">
            <h2 className="text-lg font-semibold text-ink-900">Access</h2>
            <div className="mt-1 divide-y divide-ink-100">
              <Toggle
                label="Require two-step sign-in for the team"
                help={data.twoStep || s.requireStaffTwoStep ? "Anyone without it must set it up before they can open the dashboard." : "Turn it on for yourself first, further down."}
                checked={s.requireStaffTwoStep}
                disabled={off || (!data.twoStep && !s.requireStaffTwoStep)}
                onChange={(v) => save({ requireStaffTwoStep: v })}
              />
              <Toggle label="Let new clients sign up" help="Turn off for a while if you're getting fake sign-ups." checked={s.signUpsOpen} disabled={off} onChange={(v) => save({ signUpsOpen: v })} />
            </div>
          </section>

          <section className="dash-card">
            <h2 className="text-lg font-semibold text-ink-900">Emails to the team</h2>
            <p className="mt-1.5 text-ink-600">The dashboard bell always shows these, whatever you choose here.</p>
            <div className="mt-1 divide-y divide-ink-100">
              <Toggle label="Failed payments" checked={s.alertFailedPayments} disabled={off} onChange={(v) => save({ alertFailedPayments: v })} />
              <Toggle label="New recovery cases" checked={s.alertNewCases} disabled={off} onChange={(v) => save({ alertNewCases: v })} />
              <Toggle label="New support tickets" checked={s.alertNewTickets} disabled={off} onChange={(v) => save({ alertNewTickets: v })} />
            </div>
          </section>

          <section className="dash-card">
            <h2 className="text-lg font-semibold text-ink-900">Message to every client</h2>
            <p className="mt-1.5 text-ink-600">Shows at the top of client dashboards. Leave it empty to hide it.</p>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void save({ portalNotice: notice });
              }}
            >
              <textarea
                aria-label="Message to every client"
                rows={3}
                maxLength={240}
                value={notice}
                disabled={!data.ready}
                onChange={(e) => setNotice(e.target.value)}
                className="field"
                placeholder="We're closed on Monday. Emergencies still go to WhatsApp."
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-ink-500">{240 - notice.length} characters left</span>
                <button type="submit" disabled={off || notice.trim() === s.portalNotice} className="btn btn-primary btn-sm">
                  Save message
                </button>
              </div>
            </form>
          </section>

          <section className="dash-card">
            <h2 className="text-lg font-semibold text-ink-900">Connected services</h2>
            <ul className="mt-2 divide-y divide-ink-100">
              {data.services.map((x) => (
                <li key={x.name} className="flex items-center justify-between gap-4 py-3">
                  <span>
                    <span className="block font-medium text-ink-900">{x.name}</span>
                    <span className="text-sm text-ink-500">{x.help}</span>
                  </span>
                  <span className={`flex shrink-0 items-center gap-1.5 text-sm font-semibold ${x.ok ? "text-risk-low" : "text-risk-medium"}`}>
                    <Icon name={x.ok ? "check" : "alert"} className="h-4 w-4" />
                    {x.ok ? "Set up" : "Not set up"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-5">
          <SecuritySettings staff onTwoStepChange={(on) => setData({ ...data, twoStep: on })} />
          <section className="dash-card">
            <h2 className="text-lg font-semibold text-ink-900">Prices and bank details</h2>
            <p className="mt-1.5 text-ink-600">What clients see. These live in the code, so ask your developer to change them.</p>
            <dl className="mt-4 divide-y divide-ink-100">
              {[
                ["Bank", bankDetails.bankName],
                ["Account number", bankDetails.accountNumber],
                ["Account name", bankDetails.accountName],
                ...FOLLOWER_RANGES.map((r) => [r.label, formatNaira(r.feeKobo)]),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt>{k}</dt>
                  <dd className="t-num text-right font-medium text-ink-900">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
