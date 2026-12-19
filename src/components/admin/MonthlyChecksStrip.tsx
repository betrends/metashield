"use client";

// Admin dashboard strip: monthly checks overdue / waiting for review / team
// checks booked, linking to Admin → Monthly checks. Hidden until set up.

import { useEffect, useState } from "react";
import Link from "next/link";

type Counts = { overdue: number; review: number; flagged: number; bookingsUpcoming: number; protected: number };

export function MonthlyChecksStrip() {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/monthly-checks", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ready?: boolean; counts?: Counts } | null) => {
        if (!cancelled && d?.ready && d.counts) setCounts(d.counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!counts || counts.protected === 0) return null;

  const pills: { label: string; n: number; cls: string }[] = [
    { label: "Overdue", n: counts.overdue, cls: counts.overdue ? "bg-risk-high-bg text-risk-high ring-risk-high/30" : "" },
    { label: "Waiting for review", n: counts.review, cls: counts.review ? "bg-brand-50 text-brand-700 ring-brand-200" : "" },
    { label: "Team checks booked", n: counts.bookingsUpcoming, cls: counts.bookingsUpcoming ? "bg-brand-50 text-brand-700 ring-brand-200" : "" },
  ];

  return (
    <Link
      href="/admin/monthly-checks"
      className={`flex flex-wrap items-center gap-3 rounded-2xl border bg-white px-5 py-4 shadow-sm transition-colors hover:border-brand-300 ${
        counts.overdue ? "border-risk-high/40" : "border-ink-100"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-900">Monthly compliance checks</p>
        <p className="mt-0.5 text-xs text-ink-500">
          {counts.overdue
            ? `${counts.overdue} account${counts.overdue === 1 ? "" : "s"} overdue. Message the client${counts.overdue === 1 ? "" : "s"} on WhatsApp.`
            : counts.review
              ? `${counts.review} check${counts.review === 1 ? "" : "s"} to review${counts.flagged ? `, ${counts.flagged} with a "No"` : ""}.`
              : "All caught up."}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {pills.map((p) => (
          <span
            key={p.label}
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${p.cls || "bg-ink-50 text-ink-400 ring-ink-100"}`}
          >
            {p.label} {p.n}
          </span>
        ))}
      </div>
      <span className="text-sm font-semibold text-brand-700">Open</span>
    </Link>
  );
}
