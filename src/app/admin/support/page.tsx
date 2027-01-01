"use client";

import { useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { Notice } from "@/components/portal/AuthCard";
import { Icon } from "@/components/site/Icon";
import { PlatformMark } from "@/components/site/PlatformMark";
import { formatNaira } from "@/lib/portal/case-fees";
import { confirmFeeText, recoveryFeeKobo } from "@/lib/recovery-request";
import { whatsappTo } from "@/lib/admin/whatsapp";

type Ticket = {
  id: string;
  source: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: "open" | "resolved";
  created_at: string;
  metadata: Record<string, unknown> | null;
  screenshotUrl: string | null;
};

const SOURCE: Record<string, string> = {
  contact_form: "Contact form",
  health_check: "Account health check",
  recovery_eligibility: "Recovery request",
  payment_receipt: "Payment receipt",
};
const DETAILS = [
  ["platform", "Platform"],
  ["username", "Account"],
  ["problem", "Problem"],
  ["followers", "Followers"],
] as const;

// Same reference the client's WhatsApp message carries.
const reference = (id: string) => id.slice(0, 8).toUpperCase();

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<Ticket[] | null | "failed">(null);
  const [filter, setFilter] = useState<"open" | "recovery" | "all">("open");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/admin/support", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setTickets(d.tickets ?? []))
      .catch(() => setTickets("failed"));
  }, []);

  async function toggle(t: Ticket) {
    const status = t.status === "open" ? "resolved" : "open";
    setBusyId(t.id);
    const res = await fetch("/api/admin/support/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: t.id, status }),
    }).catch(() => null);
    setError(!res?.ok);
    if (res?.ok) setTickets((prev) => (Array.isArray(prev) ? prev.map((x) => (x.id === t.id ? { ...x, status } : x)) : prev));
    setBusyId(null);
  }

  const all = Array.isArray(tickets) ? tickets : [];
  const q = search.trim().toLowerCase().replace(/^#/, "");
  const visible = all.filter(
    (t) =>
      (filter === "all" || (t.status === "open" && (filter === "open" || t.source === "recovery_eligibility"))) &&
      (!q || [reference(t.id), t.name, t.email, t.phone, t.message, t.metadata?.username].some((v) => String(v ?? "").toLowerCase().includes(q))),
  );
  const open = all.filter((t) => t.status === "open");
  const tabs = [
    ["open", `Open (${open.length})`],
    ["recovery", `Recovery (${open.filter((t) => t.source === "recovery_eligibility").length})`],
    ["all", "All"],
  ] as const;

  return (
    <div>
      <h1 className="dash-title">Support tickets</h1>
      <p className="mt-1 text-ink-600">Recovery requests and messages from the website. Search the reference from a client&apos;s WhatsApp message to find theirs.</p>
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-1 rounded-full bg-ink-100 p-1" role="group" aria-label="Filter tickets">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`min-h-10 flex-1 rounded-full px-4 text-[0.95rem] font-semibold whitespace-nowrap ${filter === id ? "bg-surface text-ink-900 shadow-(--shadow-soft)" : "text-ink-600 hover:text-ink-900"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative md:w-80">
          <span className="sr-only">Search tickets</span>
          <Icon name="search" className="absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-ink-500" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, name or username" className="field !pl-11" />
        </label>
      </div>
      {error ? (
        <div className="mt-4">
          <Notice tone="bad">Couldn&apos;t update that ticket. Please try again.</Notice>
        </div>
      ) : null}
      <div className="mt-5 space-y-3">
        {tickets === null ? <BrandLoader label="Loading…" /> : null}
        {tickets === "failed" ? <Notice tone="bad">Couldn&apos;t load the tickets. Reload the page.</Notice> : null}
        {Array.isArray(tickets) && !visible.length ? (
          <p className="dash-card py-12 text-center text-ink-600">{q ? "No ticket matches that." : filter === "all" ? "No tickets yet." : "Nothing open. You're all caught up."}</p>
        ) : null}
        {visible.map((t) => {
          const fee =
            t.source !== "recovery_eligibility"
              ? null
              : typeof t.metadata?.feeKobo === "number"
                ? t.metadata.feeKobo
                : recoveryFeeKobo(t.metadata?.followers ?? t.metadata?.followerRange);
          const wa = whatsappTo(
            t.phone,
            `Hello ${t.name.split(" ")[0]}, this is MetaShield about your request #${reference(t.id)}.${fee ? ` ${confirmFeeText(fee)}` : ""}`,
          );
          const askShot =
            t.source === "recovery_eligibility" && !t.screenshotUrl && !t.metadata?.screenshot && t.status === "open"
              ? whatsappTo(
                  t.phone,
                  `Hello ${t.name.split(" ")[0]}, this is MetaShield about your request #${reference(t.id)}. Please send a screenshot of what you see when you try to open the account, so we can start. Please don't send your password or any code.`,
                )
              : null;
          const details = DETAILS.filter(([k]) => typeof t.metadata?.[k] === "string" && t.metadata[k]);
          return (
            <article key={t.id} className="dash-card">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
                <span className="t-num font-semibold text-ink-900">#{reference(t.id)}</span>
                {fee ? <span className="t-num rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-800">Fee {formatNaira(fee)}</span> : null}
                <span>{t.metadata?.type === "delete_request" ? "Account deletion" : (SOURCE[t.source] ?? "Message")}</span>
                <span className="ml-auto">{new Date(t.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-ink-900">{t.name}</h2>
              <p className="break-words text-ink-600">{[t.email, t.phone].filter(Boolean).join(", ")}</p>
              {details.length ? (
                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-ink-100 pt-4 sm:grid-cols-4">
                  {details.map(([k, label]) => (
                    <div key={k} className="min-w-0">
                      <dt className="text-sm text-ink-500">{label}</dt>
                      <dd className="font-medium break-words text-ink-900">{String(t.metadata![k])}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {t.message ? <p className="mt-4 max-w-3xl whitespace-pre-line text-ink-700">{t.message}</p> : null}
              {t.screenshotUrl ? (
                <a href={t.screenshotUrl} target="_blank" rel="noopener noreferrer" className="link mt-4 inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.screenshotUrl} alt={`Screenshot from ${t.name}`} loading="lazy" className="mb-2 max-h-64 max-w-full rounded-xl border border-ink-200" />
                  Open screenshot
                </a>
              ) : null}
              <div className="mt-5 flex flex-wrap gap-2">
                {askShot ? (
                  <a href={askShot} target="_blank" rel="noopener noreferrer" className="btn btn-quiet btn-sm">
                    <Icon name="upload" className="h-4.5 w-4.5" />
                    Ask for screenshot
                  </a>
                ) : null}
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                    <PlatformMark name="whatsapp" className="h-4.5 w-4.5" />
                    Reply on WhatsApp
                  </a>
                ) : null}
                <a href={`mailto:${t.email}?subject=${encodeURIComponent(`MetaShield request ${reference(t.id)}`)}`} className="btn btn-quiet btn-sm">
                  <Icon name="mail" className="h-4.5 w-4.5" />
                  Email
                </a>
                <button type="button" onClick={() => toggle(t)} disabled={busyId === t.id} className="btn btn-quiet btn-sm">
                  {t.status === "open" ? "Mark resolved" : "Reopen"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
