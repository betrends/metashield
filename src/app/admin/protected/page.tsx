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
  status: "protected" | "not_covered" | "no_package";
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
};

const kindOf = (platform: string) => {
  const p = platform.toLowerCase();
  return p.includes("instagram") ? "instagram" : p.includes("facebook") ? "facebook" : "other";
};

// Every account MetaShield protects, newest first. Instagram by default.
export default function AdminProtectedAccountsPage() {
  const [rows, setRows] = useState<Row[] | "loading" | "unauthorized" | "error">("loading");
  const [filter, setFilter] = useState<Filter>("instagram");
  const [onlyProtected, setOnlyProtected] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/admin/protected-accounts")
      .then(async (res) => {
        if (res.status === 403) return setRows("unauthorized");
        if (!res.ok) return setRows("error");
        const data = await res.json();
        setRows(data.accounts ?? []);
      })
      .catch(() => setRows("error"));
  }, []);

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

  if (rows === "unauthorized") return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink-900">Protected accounts</h1>
      <p className="mt-1 text-sm text-ink-500">Every Instagram and Facebook account MetaShield is protecting, newest first.</p>

      {/* Totals */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Instagram protected", value: count("instagram") },
          { label: "Facebook protected", value: count("facebook") },
          { label: "Not covered by a package", value: list.filter((r) => r.status !== "protected").length },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-ink-500">{s.label}</p>
            <p className="mt-1 text-3xl font-semibold text-ink-900">{rows === "loading" ? "—" : s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-ink-200 bg-white p-1">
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
          className="ml-auto h-10 w-full max-w-xs rounded-xl border border-ink-200 bg-white px-3 text-sm outline-none focus:border-brand-400"
        />
      </div>

      {rows === "loading" ? (
        <BrandLoader label="Loading…" />
      ) : rows === "error" ? (
        <p className="mt-8 text-sm text-risk-high">Couldn&apos;t load the accounts. Refresh to try again.</p>
      ) : shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-ink-400">No accounts match.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Account</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Package</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Health</th>
                  <th className="px-5 py-3 font-medium">Added</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-ink-50 last:border-b-0 hover:bg-ink-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white ${
                            kindOf(r.platform) === "instagram"
                              ? "bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]"
                              : kindOf(r.platform) === "facebook"
                                ? "bg-[#1877f2]"
                                : "bg-ink-400"
                          }`}
                        >
                          {kindOf(r.platform) === "instagram" ? "IG" : kindOf(r.platform) === "facebook" ? "FB" : r.platform.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          {r.url ? (
                            <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-900 hover:text-brand-600">
                              {displayHandle(r.platform, r.handle)} <span aria-hidden="true">↗</span>
                            </a>
                          ) : (
                            <span className="font-semibold text-ink-900">{r.handle}</span>
                          )}
                          <p className="text-xs text-ink-500">{r.platform}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/clients/${r.client.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                        {r.client.name || r.client.email || "—"}
                      </Link>
                      {r.client.name && r.client.email ? <p className="text-xs text-ink-500">{r.client.email}</p> : null}
                    </td>
                    <td className="px-5 py-3.5 text-ink-600">
                      {r.packageName ? (
                        <>
                          {r.packageName}
                          {r.trial ? <span className="text-xs text-ink-400"> · free month</span> : null}
                          {r.renewsOn ? (
                            <p className="text-xs text-ink-400">
                              until {new Date(r.renewsOn).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                    </td>
                    <td className="px-5 py-3.5 text-ink-600">{r.health}/100</td>
                    <td className="px-5 py-3.5 text-ink-500">
                      {new Date(r.addedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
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
