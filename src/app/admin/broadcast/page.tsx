"use client";

// Admin → Email users: send one email to registered clients and/or form
// leads who asked to be emailed. Choose who gets it, check the preview,
// send a test to yourself, then send. Unsubscribed people and staff are
// always left out (lib/server/broadcast.ts).

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import {
  BROADCAST_LIMITS,
  BROADCAST_LINKS,
  DEFAULT_BROADCAST_CONTENT,
  AUTOPAY_BROADCAST_CONTENT,
  AUTOPAY_SUBJECT,
  FREE_MONTH_BROADCAST_CONTENT,
  FREE_MONTH_SUBJECT,
  NEW_YEAR_BROADCAST_CONTENT,
  NEW_YEAR_SUBJECT,
  type BroadcastContent,
  type BroadcastLink,
} from "@/lib/broadcast-content";

const DRAFT_KEY = "ms-broadcast-draft-v1";

type ClientAudience = "all" | "no_package" | "with_package" | "no_autopay" | "none";
type HistoryRow = {
  id: string;
  subject: string;
  audience: { clients?: ClientAudience; leads?: boolean; extraCount?: number; activePackages?: boolean } | null;
  status: "sending" | "done" | "stopped" | "failed";
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
};
type Info = {
  count: number;
  activePackageCount: number;
  history: HistoryRow[];
  setupNeeded: boolean;
  sender: { ok: boolean; from: string };
  adminEmail: string;
  defaultSubject: string;
};

const clientOptions: { value: ClientAudience; label: string; hint: string }[] = [
  { value: "all", label: "All registered clients", hint: "Everyone with a MetaShield account" },
  { value: "with_package", label: "Only protection clients", hint: "Clients with an active MetaShield package" },
  { value: "no_package", label: "Only recovery clients (no package)", hint: "Leaves out clients who already have a package" },
  {
    value: "no_autopay",
    label: "Package, but automatic payment off",
    hint: "Monthly or Annual clients whose package won't renew by itself (e.g. paid before automatic payment, or by transfer)",
  },
  { value: "none", label: "No registered clients", hint: "" },
];

function audienceLabel(a: HistoryRow["audience"]) {
  const parts: string[] = [];
  if (a?.activePackages) return "Protection checklist · clients with an active package";
  if (a?.clients === "all") parts.push("All clients");
  if (a?.clients === "no_package") parts.push("Recovery clients (no package)");
  if (a?.clients === "with_package") parts.push("Protection clients");
  if (a?.clients === "no_autopay") parts.push("Automatic payment off");
  if (a?.leads) parts.push("Form leads");
  if (a?.extraCount) parts.push(`${a.extraCount} extra email${a.extraCount === 1 ? "" : "s"}`);
  return parts.join(" + ") || "—";
}

function newRequestId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export default function AdminBroadcastPage() {
  const [clients, setClients] = useState<ClientAudience>("all");
  const [leads, setLeads] = useState(true);
  const [subject, setSubject] = useState("");
  const [info, setInfo] = useState<Info | "loading" | "unauthorized" | "error">("loading");
  const [counting, setCounting] = useState(false);
  const [testState, setTestState] = useState<{ kind: "idle" | "busy" | "ok" | "error"; text?: string }>({ kind: "idle" });
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ kind: "ok" | "error"; text: string; resumeId?: string } | null>(null);
  const [extraText, setExtraText] = useState("");
  const [extraConsent, setExtraConsent] = useState(false);
  const [extraCheck, setExtraCheck] = useState<{ count: number; extraValid: number; invalid: string[] } | null>(null);
  const [checkingExtra, setCheckingExtra] = useState(false);
  const requestId = useRef<string>(newRequestId());
  const checklistRequestId = useRef<string>(newRequestId());
  const [checklist, setChecklist] = useState<{ kind: "idle" | "busy" | "ok" | "error"; action?: string; text?: string }>({ kind: "idle" });
  const [confirmChecklist, setConfirmChecklist] = useState(false);
  const [showChecklistPreview, setShowChecklistPreview] = useState(false);
  const subjectTouched = useRef(false);
  const [content, setContent] = useState<BroadcastContent>(DEFAULT_BROADCAST_CONTENT);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const draftLoaded = useRef(false);
  const edit = <K extends keyof BroadcastContent>(key: K, value: BroadcastContent[K]) => setContent((c) => ({ ...c, [key]: value }));

  const load = useCallback(async () => {
    setCounting(true);
    try {
      const res = await fetch(`/api/admin/broadcast?clients=${clients}&leads=${leads ? 1 : 0}`, { cache: "no-store" });
      if (res.status === 403) return setInfo("unauthorized");
      if (!res.ok) throw new Error(String(res.status));
      const data: Info = await res.json();
      setInfo(data);
      if (!subjectTouched.current) setSubject(data.defaultSubject);
    } catch {
      setInfo((prev) => (prev === "loading" ? "error" : prev));
    } finally {
      setCounting(false);
    }
  }, [clients, leads]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  // Keep what's being written if the page is closed or refreshed (this
  // browser only).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved?.content) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setContent({ ...DEFAULT_BROADCAST_CONTENT, ...saved.content });
      }
      if (typeof saved?.subject === "string" && saved.subject) {
        subjectTouched.current = true;
        setSubject(saved.subject);
      }
    } catch {
      // no saved draft
    }
    draftLoaded.current = true;
  }, []);
  useEffect(() => {
    if (!draftLoaded.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ subject: subjectTouched.current ? subject : "", content }));
    } catch {
      // storage blocked
    }
  }, [subject, content]);

  // Live preview of the email being written (built by the server, exactly
  // as it will be sent).
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/broadcast", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "preview", content }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && typeof data.html === "string") setPreviewHtml(data.html);
      } catch {
        // keep the last preview
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [content]);

  function loadFreeMonthEmail() {
    setContent(FREE_MONTH_BROADCAST_CONTENT);
    subjectTouched.current = true;
    setSubject(FREE_MONTH_SUBJECT);
  }

  function loadNewYearEmail() {
    setContent(NEW_YEAR_BROADCAST_CONTENT);
    subjectTouched.current = true;
    setSubject(NEW_YEAR_SUBJECT);
    setClients("all");
    setLeads(false); // it thanks people for being with us
  }

  function loadAutopayEmail() {
    setContent(AUTOPAY_BROADCAST_CONTENT);
    subjectTouched.current = true;
    setSubject(AUTOPAY_SUBJECT);
    setClients("no_autopay");
    setLeads(false); // only clients with a package
  }

  function resetEmail() {
    setContent(DEFAULT_BROADCAST_CONTENT);
    subjectTouched.current = false;
    if (info !== "loading" && info !== "unauthorized" && info !== "error") setSubject(info.defaultSubject);
  }

  // Pasted emails: re-count (on the server) shortly after typing stops.
  useEffect(() => {
    if (!extraText.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExtraCheck(null);
      return;
    }
    setCheckingExtra(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/broadcast", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "count", clients, leads, extra: extraText }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setExtraCheck(data);
      } catch {
        // keep the last count
      } finally {
        if (!cancelled) setCheckingExtra(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [extraText, clients, leads]);

  if (info === "loading") return <BrandLoader size="page" label="Loading…" />;
  if (info === "unauthorized") return <p className="text-sm text-ink-500">Only the admin can send emails to users.</p>;
  if (info === "error") {
    return (
      <div className="rounded-[1.25rem] border border-ink-100 bg-surface p-8 text-center ">
        <p className="text-sm font-semibold text-ink-900">Couldn&apos;t load this page.</p>
        <button onClick={load} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  const hasExtraText = extraText.trim().length > 0;
  const extraValid = extraCheck?.extraValid ?? 0;
  const count = hasExtraText && extraCheck ? extraCheck.count : info.count;
  const busyCounting = counting || (hasExtraText && checkingExtra);
  const nothingSelected = clients === "none" && !leads && extraValid === 0;
  const blocked = info.setupNeeded || !info.sender.ok;
  const needsConsent = extraValid > 0 && !extraConsent;
  const canSend = !blocked && !nothingSelected && count > 0 && !busyCounting && !sending && !needsConsent;

  async function checklistAction(action: "test_checklist" | "send_checklist") {
    setChecklist({ kind: "busy", action });
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(action === "send_checklist" ? { action, requestId: checklistRequestId.current } : { action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) throw new Error("A send is already running. Wait for it to finish, then refresh this page.");
      if (!res.ok) throw new Error(data.detail || "Something went wrong. Refresh the page to see what went out.");
      if (action === "test_checklist") {
        setChecklist({ kind: "ok", text: `Test sent to ${data.sentTo}. Check your inbox (and spam folder).` });
      } else {
        const parts = [`Checklist sent to ${data.sent} ${data.sent === 1 ? "client" : "clients"}.`];
        if (data.failed) parts.push(`${data.failed} couldn't be sent — use "Try the rest again" below.`);
        if (data.left) parts.push(`${data.left} still waiting — use "Try the rest again" below.`);
        setChecklist({ kind: data.failed || data.left ? "error" : "ok", text: parts.join(" ") });
        checklistRequestId.current = newRequestId();
        load();
      }
    } catch (err) {
      setChecklist({ kind: "error", text: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  async function sendTest() {
    setTestState({ kind: "busy" });
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "test", subject, content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || data.error || "Couldn't send the test.");
      setTestState({ kind: "ok", text: `Test sent to ${data.sentTo}. Check your inbox (and spam folder).` });
    } catch (err) {
      setTestState({ kind: "error", text: err instanceof Error ? err.message : "Couldn't send the test." });
    }
  }

  async function post(body: Record<string, unknown>) {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setResult({ kind: "error", text: "A send is already running. Wait for it to finish, then refresh this page." });
      } else if (!res.ok) {
        setResult({
          kind: "error",
          text:
            data.error === "setup_needed"
              ? "The database setup for bulk emails hasn't been run yet."
              : data.error === "setup_needed_content"
                ? "Nothing was sent. Run the small database update for editable emails (migration 018) in Supabase, then try again."
                : data.error === "setup_needed_extra"
                ? "Nothing was sent. Run the small database update for extra emails (migration 017) in Supabase, then try again."
                : data.error === "extra_consent_required"
                  ? "Tick the box confirming the extra emails know MetaShield, then try again."
                  : "Something went wrong. Nothing more will be sent — refresh the page to see what went out.",
        });
      } else {
        const parts = [`Sent to ${data.sent} ${data.sent === 1 ? "person" : "people"}.`];
        if (data.failed) parts.push(`${data.failed} couldn't be sent.`);
        if (data.left) parts.push(`${data.left} still waiting.`);
        if (body.action === "send") {
          setExtraText(""); // so the same list isn't sent again by accident
          setExtraConsent(false);
        }
        setResult({
          kind: data.failed || data.left ? "error" : "ok",
          text: parts.join(" "),
          resumeId: data.failed || data.left ? data.broadcastId : undefined,
        });
      }
    } catch {
      setResult({ kind: "error", text: "The connection dropped. Refresh the page to see what went out before trying again." });
    } finally {
      setSending(false);
      requestId.current = newRequestId(); // the next send is a new send
      load();
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="dash-title">Email users</h1>
        <p className="mt-1 text-sm text-ink-500">
          Send one email to your clients, people who asked to be emailed, and any other emails you add. People who unsubscribed are always left out.
        </p>
      </div>

      {info.setupNeeded ? (
        <Notice title="One-time setup needed">
          The database tables for bulk emails aren&apos;t there yet. Run migration 016 in Supabase, then refresh this page.
        </Notice>
      ) : null}
      {!info.sender.ok ? (
        <Notice title="Set up your sending address first">
          Emails are sent from <strong>{info.sender.from || "Resend's test address"}</strong>, which only reaches your own inbox.
          Verify your domain in Resend and set RESEND_FROM_EMAIL (for example: MetaShield &lt;hello@yourdomain.com&gt;) in Vercel.
        </Notice>
      ) : null}

      {/* Protection checklist to clients who already have a package */}
      <section className="mt-6 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-risk-high">Compulsory</p>
            <h2 className="mt-1 text-base font-semibold text-ink-900">Send the protection checklist to clients with an active package</h2>
            <p className="mt-1 text-sm text-ink-500">
              The &ldquo;do these / don&apos;t do these&rdquo; email. New clients get it automatically when their package starts — use this
              once for clients who joined before.{" "}
              <strong className="text-ink-800">
                {info.activePackageCount.toLocaleString("en-NG")} {info.activePackageCount === 1 ? "client" : "clients"}
              </strong>{" "}
              have an active package.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:w-56">
            <button
              type="button"
              onClick={() => setConfirmChecklist(true)}
              disabled={blocked || info.activePackageCount === 0 || checklist.kind === "busy" || sending}
              className="rounded-full bg-brand-400 px-5 py-2.5 text-sm font-bold text-on-brand shadow-md shadow-brand-600/25 transition hover:bg-brand-300 disabled:opacity-50"
            >
              {checklist.kind === "busy" && checklist.action === "send_checklist" ? "Sending…" : `Send to ${info.activePackageCount.toLocaleString("en-NG")}`}
            </button>
            <button
              type="button"
              onClick={() => checklistAction("test_checklist")}
              disabled={checklist.kind === "busy" || info.setupNeeded}
              className="rounded-full border border-ink-200 bg-surface px-5 py-2.5 text-sm font-semibold text-ink-800 transition hover:border-brand-400 disabled:opacity-50"
            >
              {checklist.kind === "busy" && checklist.action === "test_checklist" ? "Sending test…" : "Send a test to me"}
            </button>
            <button
              type="button"
              onClick={() => setShowChecklistPreview((v) => !v)}
              aria-expanded={showChecklistPreview}
              className="rounded-full px-5 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              {showChecklistPreview ? "Hide preview ▲" : "Preview email ▼"}
            </button>
          </div>
        </div>
        {showChecklistPreview ? (
          <div className="mt-5 overflow-hidden rounded-[1.25rem] border border-ink-100 bg-surface ">
            <div className="border-b border-ink-100 px-4 py-3">
              <p className="truncate text-sm font-semibold text-ink-900">Compulsory: do these 6 things to keep your account protected</p>
              <p className="text-xs text-ink-400">From {info.sender.from || "MetaShield"} · sample client shown as &ldquo;Sample&rdquo;</p>
            </div>
            <iframe
              title="Protection checklist email preview"
              src="/api/admin/broadcast?preview=checklist"
              sandbox=""
              className="mx-auto block h-[720px] w-full max-w-[640px] bg-[#f0f8ff]"
            />
          </div>
        ) : null}
        {checklist.kind === "ok" || checklist.kind === "error" ? (
          <p className={`mt-3 text-sm ${checklist.kind === "ok" ? "text-risk-low" : "text-risk-medium"}`}>{checklist.text}</p>
        ) : null}
      </section>

      {confirmChecklist ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl">
            <p className="text-lg font-bold text-ink-900">Send the checklist now?</p>
            <p className="mt-2 text-sm text-ink-600">
              The compulsory protection checklist will go to{" "}
              <strong>
                {info.activePackageCount.toLocaleString("en-NG")} {info.activePackageCount === 1 ? "client" : "clients"}
              </strong>{" "}
              with an active package. This can&apos;t be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmChecklist(false)}
                className="rounded-full border border-ink-200 px-5 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmChecklist(false);
                  checklistAction("send_checklist");
                }}
                className="rounded-full bg-brand-400 px-5 py-2.5 text-sm font-bold text-on-brand hover:bg-brand-300"
              >
                Yes, send to {info.activePackageCount.toLocaleString("en-NG")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-6">
          {/* 1. Who */}
          <section className="rounded-[1.25rem] border border-ink-100 bg-surface p-5  sm:p-6">
            <StepTitle n={1} title="Who gets it" />
            <div className="mt-4 space-y-2">
              {clientOptions.map((o) => (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                    clients === o.value ? "border-brand-400 bg-brand-50/60" : "border-ink-100 hover:border-ink-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="clients"
                    className="mt-1 accent-brand-600"
                    checked={clients === o.value}
                    onChange={() => {
                      setClients(o.value);
                      if (o.value === "with_package" || o.value === "no_autopay") setLeads(false); // form leads aren't protection clients
                    }}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink-900">{o.label}</span>
                    {o.hint ? <span className="block text-xs text-ink-500">{o.hint}</span> : null}
                  </span>
                </label>
              ))}
            </div>
            <label
              className={`mt-3 flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                leads ? "border-brand-400 bg-brand-50/60" : "border-ink-100 hover:border-ink-200"
              }`}
            >
              <input type="checkbox" className="mt-1 accent-brand-600" checked={leads} onChange={(e) => setLeads(e.target.checked)} />
              <span>
                <span className="block text-sm font-semibold text-ink-900">Also people who filled a form</span>
                <span className="block text-xs text-ink-500">
                  Health check or eligibility check, with &ldquo;email me&rdquo; ticked. Anyone who already has a package is left out.
                </span>
              </span>
            </label>

            <div className="mt-3 rounded-xl border border-ink-100 px-4 py-3">
              <label htmlFor="extra-emails" className="block text-sm font-semibold text-ink-900">
                Add other emails <span className="font-normal text-ink-400">(optional)</span>
              </label>
              <p className="text-xs text-ink-500">For people who aren&apos;t on the platform. Paste them separated by commas, spaces or one per line.</p>
              <textarea
                id="extra-emails"
                value={extraText}
                onChange={(e) => {
                  setExtraText(e.target.value);
                  setExtraConsent(false);
                }}
                rows={4}
                placeholder={"ada@gmail.com, tunde@yahoo.com\nchioma@outlook.com"}
                className="mt-2 w-full resize-y rounded-xl border border-ink-200 px-3 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
              {hasExtraText ? (
                <div className="mt-2 space-y-2 text-xs">
                  <p className="text-ink-600">
                    {checkingExtra && !extraCheck ? "Checking…" : `${extraValid.toLocaleString("en-NG")} email${extraValid === 1 ? "" : "s"} added`}
                    {extraValid >= 2000 ? " (the most you can add at once)" : ""}
                  </p>
                  {extraCheck && extraCheck.invalid.length > 0 ? (
                    <p className="rounded-lg bg-risk-medium-bg px-3 py-2 text-risk-medium">
                      {extraCheck.invalid.length} {extraCheck.invalid.length === 1 ? "doesn't" : "don't"} look like an email and will be skipped:{" "}
                      <span className="break-all font-medium">{extraCheck.invalid.slice(0, 5).join(", ")}{extraCheck.invalid.length > 5 ? "…" : ""}</span>
                    </p>
                  ) : null}
                  {extraValid > 0 ? (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-brand-50/70 px-3 py-2.5 text-ink-700">
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-brand-600"
                        checked={extraConsent}
                        onChange={(e) => setExtraConsent(e.target.checked)}
                      />
                      <span>
                        <strong className="text-ink-900">These people know MetaShield and expect to hear from us.</strong> Emailing strangers can get your
                        emails sent to spam. Anyone who unsubscribed or already has a package is skipped.
                      </span>
                    </label>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="ms-dark mt-5 flex items-center justify-between gap-3 rounded-xl bg-ink-900 px-4 py-3 text-white">
              <span className="text-sm text-ink-200">This email will go to</span>
              <span className="text-lg font-bold">
                {nothingSelected ? "nobody" : busyCounting ? "…" : `${count.toLocaleString("en-NG")} ${count === 1 ? "person" : "people"}`}
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-400">Each address gets it once. Staff and unsubscribed people are left out.</p>
          </section>

          {/* 2. The email */}
          <section className="rounded-[1.25rem] border border-ink-100 bg-surface p-5  sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <StepTitle n={2} title="Write the email" />
              <button type="button" onClick={resetEmail} className="shrink-0 text-xs font-semibold text-brand-700 hover:underline">
                Reset to the original
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-risk-low-bg px-3.5 py-2.5 ring-1 ring-risk-low/30">
              <span className="text-xs font-semibold text-risk-low">Ready-made:</span>
              <button
                type="button"
                onClick={loadNewYearEmail}
                className="rounded-full bg-brand-400 px-3.5 py-1.5 text-xs font-bold text-on-brand shadow-sm hover:bg-brand-300"
              >
                Use the New Year email
              </button>
              <button
                type="button"
                onClick={loadFreeMonthEmail}
                className="rounded-full bg-brand-400 px-3.5 py-1.5 text-xs font-bold text-on-brand shadow-sm hover:bg-brand-300"
              >
                Use the protection email
              </button>
              <button
                type="button"
                onClick={loadAutopayEmail}
                className="rounded-full bg-brand-400 px-3.5 py-1.5 text-xs font-bold text-on-brand shadow-sm hover:bg-brand-300"
              >
                Use the automatic payment email
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-500">
              Change anything below — the preview updates as you type. Type <Code>{"{name}"}</Code> to use each person&apos;s first name, and a line with just <Code>{"{compare}"}</Code> to put the &ldquo;without / with a package&rdquo; boxes there.
            </p>

            <div className="mt-5 space-y-4">
              <Field label="Subject line">
                <input
                  value={subject}
                  maxLength={150}
                  onChange={(e) => {
                    subjectTouched.current = true;
                    setSubject(e.target.value);
                  }}
                  className={inputCls}
                />
              </Field>
              <Field label="Small label above the headline" hint="Optional. Leave empty to hide it.">
                <input value={content.label} maxLength={BROADCAST_LIMITS.label} onChange={(e) => edit("label", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Headline">
                <input value={content.headline} maxLength={BROADCAST_LIMITS.headline} onChange={(e) => edit("headline", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Text under the headline">
                <textarea value={content.intro} maxLength={BROADCAST_LIMITS.intro} rows={4} onChange={(e) => edit("intro", e.target.value)} className={inputCls} />
              </Field>
              <Field
                label="More text"
                hint={
                  <>
                    Optional. Leave an empty line to start a new paragraph. Put <Code>**two stars**</Code> around words to make them bold.
                  </>
                }
              >
                <textarea
                  value={content.message}
                  maxLength={BROADCAST_LIMITS.message}
                  rows={5}
                  placeholder="Write anything else you want to tell them…"
                  onChange={(e) => edit("message", e.target.value)}
                  className={inputCls}
                />
              </Field>

              <div>
                <p className="text-sm font-semibold text-ink-900">Show in the email</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Toggle checked={content.showComparison} onChange={(v) => edit("showComparison", v)} label="₦0 recovery fee boxes" />
                  <Toggle checked={content.showIncluded} onChange={(v) => edit("showIncluded", v)} label="What's included list" />
                  <Toggle checked={content.showPackages} onChange={(v) => edit("showPackages", v)} label="Package prices" />
                  <Toggle checked={!!content.newYear} onChange={(v) => edit("newYear", v)} label="New Year design" />
                  <Toggle checked={content.lightLook} onChange={(v) => edit("lightLook", v)} label="Light design (Instagram colours)" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Button text" hint="Leave empty for no button.">
                  <input value={content.buttonText} maxLength={BROADCAST_LIMITS.buttonText} onChange={(e) => edit("buttonText", e.target.value)} className={inputCls} />
                </Field>
                <Field label="Button goes to">
                  <select value={content.buttonLink} onChange={(e) => edit("buttonLink", e.target.value as BroadcastLink)} className={inputCls}>
                    {BROADCAST_LINKS.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              {content.buttonLink === "custom" ? (
                <Field label="Link" hint="A full web address starting with https://">
                  <input
                    value={content.customLink}
                    maxLength={BROADCAST_LIMITS.customLink}
                    placeholder="https://"
                    onChange={(e) => edit("customLink", e.target.value)}
                    className={inputCls}
                  />
                </Field>
              ) : null}
              <Field label="P.S. line" hint="Optional. Leave empty to hide it.">
                <textarea value={content.ps} maxLength={BROADCAST_LIMITS.ps} rows={2} onChange={(e) => edit("ps", e.target.value)} className={inputCls} />
              </Field>
            </div>
            <p className="mt-4 text-xs text-ink-400">Every email always ends with an unsubscribe link.</p>
          </section>

          {/* 3. Send */}
          <section className="rounded-[1.25rem] border border-ink-100 bg-surface p-5  sm:p-6">
            <StepTitle n={3} title="Test, then send" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={sendTest}
                disabled={testState.kind === "busy" || info.setupNeeded}
                className="flex-1 rounded-full border border-ink-200 px-5 py-3 text-sm font-semibold text-ink-800 transition hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
              >
                {testState.kind === "busy" ? "Sending test…" : "Send a test to me"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={!canSend}
                className="flex-1 rounded-full bg-brand-400 px-5 py-3 text-sm font-bold text-on-brand shadow-md shadow-brand-600/25 transition hover:bg-brand-300 disabled:opacity-50"
              >
                {sending ? "Sending…" : `Send to ${nothingSelected ? 0 : count.toLocaleString("en-NG")} people`}
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-400">The test goes only to {info.adminEmail}.</p>
            {needsConsent ? (
              <p className="mt-2 text-xs font-semibold text-risk-medium">Tick the box under &ldquo;Add other emails&rdquo; to send.</p>
            ) : null}
            {testState.kind === "ok" || testState.kind === "error" ? (
              <p className={`mt-3 text-sm ${testState.kind === "ok" ? "text-risk-low" : "text-risk-high"}`}>{testState.text}</p>
            ) : null}
            {sending ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
                <BrandLoader size="section" />
                Sending… keep this page open. It can take a minute for a long list.
              </div>
            ) : null}
            {result ? (
              <div
                className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                  result.kind === "ok" ? "bg-risk-low-bg text-risk-low ring-1 ring-risk-low/30" : "bg-risk-medium-bg text-risk-medium ring-1 ring-risk-medium/30"
                }`}
              >
                {result.text}
                {result.resumeId ? (
                  <button
                    type="button"
                    onClick={() => post({ action: "resume", broadcastId: result.resumeId })}
                    className="ml-2 font-semibold underline"
                  >
                    Try the rest again
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        {/* Preview */}
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-xs font-semibold text-ink-500">Preview</p>
          <div className="overflow-hidden rounded-[1.25rem] border border-ink-100 bg-surface ">
            <div className="border-b border-ink-100 px-4 py-3">
              <p className="truncate text-sm font-semibold text-ink-900">{subject || info.defaultSubject}</p>
              <p className="text-xs text-ink-400">From {info.sender.from || "MetaShield"}</p>
            </div>
            {previewHtml ? (
              <iframe title="Email preview" srcDoc={previewHtml} sandbox="" className="h-[640px] w-full bg-[#f0f8ff]" />
            ) : (
              <iframe title="Email preview" src="/api/admin/broadcast?preview=1" sandbox="" className="h-[640px] w-full bg-[#f0f8ff]" />
            )}
          </div>
        </aside>
      </div>

      {/* History */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-ink-900">Sent before</h2>
        {info.history.length === 0 ? (
          <p className="mt-2 text-sm text-ink-500">Nothing sent yet.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {info.history.map((h) => {
              const unfinished = h.status === "stopped" || h.status === "failed" || h.failed_count > 0;
              return (
                <div key={h.id} className="flex flex-col gap-2 rounded-xl border border-ink-100 bg-surface px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{h.subject}</p>
                    <p className="text-xs text-ink-500">
                      {new Date(h.created_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} ·{" "}
                      {audienceLabel(h.audience)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs">
                    <span className="rounded-full bg-risk-low-bg px-2.5 py-1 font-semibold text-risk-low">{h.sent_count} sent</span>
                    {h.failed_count ? <span className="rounded-full bg-risk-high-bg px-2.5 py-1 font-semibold text-risk-high">{h.failed_count} failed</span> : null}
                    {h.status === "sending" ? <span className="font-semibold text-brand-700">Sending…</span> : null}
                    {unfinished && h.status !== "sending" ? (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => post({ action: "resume", broadcastId: h.id })}
                        className="font-semibold text-brand-700 hover:underline disabled:opacity-50"
                      >
                        Try the rest again
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirm */}
      {confirming ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl">
            <p className="text-lg font-bold text-ink-900">Send this email now?</p>
            <p className="mt-2 text-sm text-ink-600">
              &ldquo;{subject || info.defaultSubject}&rdquo; will go to{" "}
              <strong>
                {count.toLocaleString("en-NG")} {count === 1 ? "person" : "people"}
              </strong>
              . This can&apos;t be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-full border border-ink-200 px-5 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  post({ action: "send", subject, content, clients, leads, extra: extraText, extraConsent, requestId: requestId.current });
                }}
                className="rounded-full bg-brand-400 px-5 py-2.5 text-sm font-bold text-on-brand hover:bg-brand-300"
              >
                Yes, send to {count.toLocaleString("en-NG")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-ink-200 px-4 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-ink-900">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint ? <span className="mt-1 block text-xs text-ink-400">{hint}</span> : null}
    </label>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition ${
        checked ? "border-brand-400 bg-brand-50/60 text-ink-900" : "border-ink-100 text-ink-500 hover:border-ink-200"
      }`}
    >
      <input type="checkbox" className="accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-xs text-ink-700">{children}</code>;
}

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-400 text-xs font-bold text-on-brand">{n}</span>
      <h2 className="text-base font-semibold text-ink-900">{title}</h2>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl border border-risk-medium/30 bg-risk-medium-bg px-5 py-4 text-sm text-risk-medium">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 leading-relaxed">{children}</p>
    </div>
  );
}
