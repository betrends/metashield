"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BrandLoader } from "@/components/BrandLoader";
import { displayHandle } from "@/lib/portal/profile-links";

type Row = {
  id: string;
  handle: string;
  platform: string;
  url: string | null;
  health: number;
  addedAt: string;
  status: "protected" | "not_covered" | "no_package" | "waiting" | "rejected";
  note: string | null;
  packageName: string | null;
  trial: boolean;
  renewsOn: string | null;
  client: { id: string; name: string | null; email: string | null };
};

type Filter = "instagram" | "facebook" | "all";

const STATUS: Record<Row["status"], { label: string; cls: string }> = {
  protected: { label: "Protected", cls: "bg-risk-low-bg text-risk-low ring-risk-low/30" },
  not_covered: { label: "Not covered", cls: "bg-risk-medium-bg text-risk-medium ring-risk-medium/30" },
  no_package: { label: "No package", cls: "bg-ink-100 text-ink-500 ring-ink-200" },
  waiting: { label: "Waiting for check", cls: "bg-brand-50 text-brand-700 ring-brand-200" },
  rejected: { label: "Not active", cls: "bg-risk-high-bg text-risk-high ring-risk-high/30" },
};

const REJECT_REASONS = ["Deactivated or disabled", "Account not found", "Wrong username", "Other"];

const kindOf = (platform: string) => {
  const p = platform.toLowerCase();
  return p.includes("instagram") ? "instagram" : p.includes("facebook") ? "facebook" : "other";
};

type PaidNoAccount = {
  client: { id: string; name: string | null; email: string | null };
  packageName: string;
  trial: boolean;
  since: string;
  renewsOn: string | null;
  remindersSent: number;
  daysSincePaid: number;
};

// Every account MetaShield protects, newest first. Instagram by default.
export default function AdminProtectedAccountsPage() {
  const [paidNoAccount, setPaidNoAccount] = useState<PaidNoAccount[]>([]);
  const [rows, setRows] = useState<Row[] | "loading" | "unauthorized" | "error">("loading");
  const [filter, setFilter] = useState<Filter>("instagram");
  const [onlyProtected, setOnlyProtected] = useState(true);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    fetch("/api/admin/protected-accounts", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 403) return setRows("unauthorized");
        if (!res.ok) return setRows("error");
        const data = await res.json();
        setRows(data.accounts ?? []);
        setPaidNoAccount(data.paidNoAccount ?? []);
      })
      .catch(() => setRows("error"));
  }, [reloadKey]);

  async function check(id: string, action: "verify" | "reject", reason?: string) {
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/protected-accounts/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      if (!res.ok) throw new Error();
      setRejecting(null);
      setReloadKey((k) => k + 1);
    } catch {
      setActionError("Couldn't save that. If you just updated the site, run the account check SQL in Supabase first.");
    } finally {
      setBusyId(null);
    }
  }

  const list = useMemo(() => (Array.isArray(rows) ? rows : []), [rows]);
  const count = (kind: Filter) =>
    list.filter((r) => r.status === "protected" && (kind === "all" || kindOf(r.platform) === kind)).length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/^@/, "");
    return list.filter(
      (r) =>
        (filter === "all" || kindOf(r.platform) === filter) &&
        (!onlyProtected || r.status === "protected") &&
        (!term ||
          r.handle.toLowerCase().includes(term) ||
          (r.client.name ?? "").toLowerCase().includes(term) ||
          (r.client.email ?? "").toLowerCase().includes(term)),
    );
  }, [list, filter, onlyProtected, q]);

  // One row per client: all their accounts together (one email protects them all).
  const groups = useMemo(() => {
    const byClient = new Map<string, { client: Row["client"]; packageName: string | null; trial: boolean; renewsOn: string | null; latest: string; accounts: Row[] }>();
    for (const r of shown) {
      const g = byClient.get(r.client.id);
      if (g) {
        g.accounts.push(r);
        if (r.addedAt > g.latest) g.latest = r.addedAt;
        g.packageName ??= r.packageName;
        g.renewsOn ??= r.renewsOn;
        g.trial ||= r.trial;
      } else {
        byClient.set(r.client.id, { client: r.client, packageName: r.packageName, trial: r.trial, renewsOn: r.renewsOn, latest: r.addedAt, accounts: [r] });
      }
    }
    return [...byClient.values()].sort((a, b) => (a.latest < b.latest ? 1 : -1));
  }, [shown]);

  if (rows === "unauthorized") return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink-900">Protected accounts</h1>
      <p className="mt-1 text-sm text-ink-500">
        Every Instagram and Facebook account MetaShield is protecting, grouped by client, newest first.
      </p>

      {/* Totals */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Instagram protected", value: count("instagram") },
          { label: "Facebook protected", value: count("facebook") },
          { label: "Waiting for check", value: list.filter((r) => r.status === "waiting").length },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-ink-100 bg-surface p-5 shadow-sm">
            <p className="text-sm text-ink-500">{s.label}</p>
            <p className="mt-1 text-3xl font-semibold text-ink-900">{rows === "loading" ? "—" : s.value}</p>
          </div>
        ))}
      </div>

      {/* Paid, but no account added yet */}
      {paidNoAccount.length ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <h2 className="text-base font-semibold text-ink-900">Paid but no account added yet ({paidNoAccount.length})</h2>
          <p className="mt-0.5 text-sm text-ink-600">
            These clients have an active package but haven&apos;t added the account to protect. They get up to three email reminders;
            a quick WhatsApp message helps too.
          </p>
          <ul className="mt-4 divide-y divide-amber-100 overflow-hidden rounded-xl border border-amber-100 bg-surface">
            {paidNoAccount.map((p) => {
              const days = p.daysSincePaid;
              return (
                <li key={p.client.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/clients/${p.client.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                      {p.client.name || p.client.email || "—"}
                    </Link>
                    {p.client.name && p.client.email ? <p className="text-xs text-ink-500">{p.client.email}</p> : null}
                  </div>
                  <div className="text-right text-xs text-ink-500">
                    <p className="font-medium text-ink-700">
                      {p.packageName}
                      {p.trial ? " · free month" : ""} · started {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`}
                    </p>
                    <p>{p.remindersSent ? `${p.remindersSent} of 3 reminders sent` : "No reminder sent yet"}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Waiting for check */}
      {list.some((r) => r.status === "waiting") ? (
        <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
          <h2 className="text-base font-semibold text-ink-900">
            Waiting for check ({list.filter((r) => r.status === "waiting").length})
          </h2>
          <p className="mt-0.5 text-sm text-ink-600">
            Open each account. If the profile is live, verify it. If it&apos;s deactivated, disabled or doesn&apos;t exist,
            reject it — the client is told by email either way.
          </p>
          <div className="mt-4 space-y-2">
            {list
              .filter((r) => r.status === "waiting")
              .map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-100 bg-surface px-4 py-3">
                  <div className="min-w-0 flex-1">
                    {r.url ? (
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-900 hover:text-brand-600">
                        {displayHandle(r.platform, r.handle)} <span aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      <span className="font-semibold text-ink-900">{r.handle}</span>
                    )}
                    <p className="text-xs text-ink-500">
                      {r.platform} · {r.client.name || r.client.email} · added{" "}
                      {new Date(r.addedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      {r.url ? null : " · no link: search the name on " + r.platform}
                    </p>
                  </div>
                  {rejecting === r.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {REJECT_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => check(r.id, "reject", reason)}
                          className="rounded-lg border border-risk-high/40 px-3 py-1.5 text-xs font-semibold text-risk-high hover:bg-risk-high-bg disabled:opacity-60"
                        >
                          {reason}
                        </button>
                      ))}
                      <button type="button" onClick={() => setRejecting(null)} className="text-xs font-semibold text-ink-500 hover:text-ink-900">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => check(r.id, "verify")}
                        className="rounded-lg bg-risk-low px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        {busyId === r.id ? "Saving…" : "Verify — it's live"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => setRejecting(r.id)}
                        className="rounded-lg border border-ink-200 bg-surface px-4 py-2 text-sm font-semibold text-ink-700 hover:border-risk-high hover:text-risk-high disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
          {actionError ? <p className="mt-2 text-sm text-risk-high">{actionError}</p> : null}
        </div>
      ) : null}

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-ink-200 bg-surface p-1">
          {(["instagram", "facebook", "all"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${
                filter === f ? "bg-brand-600 text-white" : "text-ink-600 hover:text-ink-900"
              }`}
            >
              {f === "all" ? "All" : f === "instagram" ? "Instagram" : "Facebook"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <input type="checkbox" checked={onlyProtected} onChange={(e) => setOnlyProtected(e.target.checked)} />
          Protected only
        </label>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search @handle, client or email"
          className="ml-auto h-10 w-full max-w-xs rounded-xl border border-ink-200 bg-surface px-3 text-sm outline-none focus:border-brand-400"
        />
      </div>

      {rows === "loading" ? (
        <BrandLoader label="Loading…" />
      ) : rows === "error" ? (
        <p className="mt-8 text-sm text-risk-high">Couldn&apos;t load the accounts. Refresh to try again.</p>
      ) : shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-surface p-10 text-center shadow-sm">
          <p className="text-sm text-ink-400">No accounts match.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Accounts</th>
                  <th className="px-5 py-3 font-medium">Package</th>
                  <th className="px-5 py-3 font-medium">Last added</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.client.id} className="border-b border-ink-50 align-top last:border-b-0 hover:bg-ink-50">
                    <td className="px-5 py-4">
                      <Link href={`/admin/clients/${g.client.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                        {g.client.name || g.client.email || "—"}
                      </Link>
                      {g.client.name && g.client.email ? <p className="text-xs text-ink-500">{g.client.email}</p> : null}
                      <p className="mt-1 text-xs text-ink-400">
                        {g.accounts.length} account{g.accounts.length === 1 ? "" : "s"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <ul className="flex flex-wrap gap-2">
                        {g.accounts.map((r) => (
                          <li key={r.id} className="inline-flex max-w-full items-center gap-2 rounded-xl border border-ink-100 bg-surface py-1.5 pl-1.5 pr-3">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[9px] font-bold text-white ${
                                kindOf(r.platform) === "instagram"
                                  ? "bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]"
                                  : kindOf(r.platform) === "facebook"
                                    ? "bg-[#1877f2]"
                                    : "bg-ink-400"
                              }`}
                              title={r.platform}
                            >
                              {kindOf(r.platform) === "instagram" ? "IG" : kindOf(r.platform) === "facebook" ? "FB" : r.platform.slice(0, 2).toUpperCase()}
                            </span>
                            {r.url ? (
                              <a href={r.url} target="_blank" rel="noopener noreferrer" className="truncate font-semibold text-ink-900 hover:text-brand-600" title={`Health ${r.health}/100`}>
                                {displayHandle(r.platform, r.handle)}
                              </a>
                            ) : (
                              <span className="truncate font-semibold text-ink-900" title={`Health ${r.health}/100`}>{r.handle}</span>
                            )}
                            {r.status !== "protected" ? (
                              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STATUS[r.status].cls}`} title={r.note ?? undefined}>
                                {STATUS[r.status].label}
                              </span>
                            ) : null}
                            {r.status === "rejected" ? (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => check(r.id, "verify")}
                                className="shrink-0 text-xs font-semibold text-brand-700 hover:text-brand-800"
                              >
                                Verify instead
                              </button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-5 py-4 text-ink-600">
                      {g.packageName ? (
                        <>
                          {g.packageName}
                          {g.trial ? <span className="text-xs text-ink-400"> · free month</span> : null}
                          {g.renewsOn ? (
                            <p className="text-xs text-ink-400">
                              until {new Date(g.renewsOn).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-ink-500">
                      {new Date(g.latest).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
