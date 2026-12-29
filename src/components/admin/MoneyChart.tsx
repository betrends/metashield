"use client";

// Money received per day, packages and recovery stacked. Point, tap or use
// the arrow keys to read a day; "Show as table" gives the same numbers.

import { useState } from "react";
import { formatNaira } from "@/lib/portal/case-fees";

export type Day = { date: string; packagesKobo: number; recoveryKobo: number; cases: number };

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (kobo: number) => {
  const n = kobo / 100;
  return n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(1)}m` : n >= 1000 ? `₦${Math.round(n / 1000)}k` : `₦${n}`;
};
// Rounds up to 1, 2, 2.5 or 5 times a power of ten.
function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= v) ?? 10) * p;
}

export function MoneyChart({ data }: { data: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const peak = Math.max(...data.map((d) => d.packagesKobo + d.recoveryKobo));
  if (!peak) return <p className="grid min-h-48 place-items-center text-center text-ink-500">No payments in the last 30 days.</p>;
  const max = niceMax(peak);
  const picked = at === null ? null : data[at];

  return (
    <div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-700">
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-chart-1" />
          Packages
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-chart-2" />
          Recovery fees
        </li>
      </ul>
      <div
        className="relative mt-5 h-52 rounded-lg pl-12"
        role="group"
        tabIndex={0}
        aria-label="Money received per day over the last 30 days. Use the left and right arrow keys to read each day."
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          setAt((i) => Math.min(data.length - 1, Math.max(0, (i ?? data.length) + (e.key === "ArrowLeft" ? -1 : 1))));
        }}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
      >
        {[1, 0.5, 0].map((g) => (
          <div key={g} className="pointer-events-none absolute right-0 left-0 flex items-center" style={{ top: `${(1 - g) * 100}%` }}>
            <span className="t-num w-12 -translate-y-1/2 pr-2 text-right text-xs text-ink-500">{g ? short(max * g) : "0"}</span>
            <span className="h-px flex-1 bg-ink-100" />
          </div>
        ))}
        <div className="relative flex h-full items-end">
          {data.map((d, i) => {
            const pk = (d.packagesKobo / max) * 100;
            const rc = (d.recoveryKobo / max) * 100;
            return (
              <div
                key={d.date}
                onPointerEnter={() => setAt(i)}
                onPointerDown={() => setAt(i)}
                className={`flex h-full flex-1 flex-col items-center justify-end gap-0.5 rounded-sm ${at === i ? "bg-brand-400/15" : ""}`}
              >
                {rc ? <span className="w-[64%] max-w-4 rounded-t-[4px] bg-chart-2" style={{ height: `${rc}%`, minHeight: 3 }} /> : null}
                {pk ? <span className={`w-[64%] max-w-4 bg-chart-1 ${rc ? "" : "rounded-t-[4px]"}`} style={{ height: `${pk}%`, minHeight: 3 }} /> : null}
              </div>
            );
          })}
        </div>
        {picked && at !== null ? (
          <div
            role="status"
            className="pointer-events-none absolute -top-2 z-10 w-44 rounded-xl border border-ink-100 bg-surface px-3 py-2.5 text-sm shadow-(--shadow-lift)"
            style={{ left: `clamp(0px, calc(3rem + (100% - 3rem) * ${(at + 0.5) / data.length} - 5.5rem), calc(100% - 11rem))` }}
          >
            <p className="font-semibold text-ink-900">{day(picked.date)}</p>
            <p className="mt-1 flex justify-between">
              Packages <span className="t-num text-ink-900">{formatNaira(picked.packagesKobo)}</span>
            </p>
            <p className="flex justify-between">
              Recovery <span className="t-num text-ink-900">{formatNaira(picked.recoveryKobo)}</span>
            </p>
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex justify-between pl-12 text-xs text-ink-500">
        {[0, 10, 20, 29].map((i) => (
          <span key={i}>{data[i] ? day(data[i].date) : ""}</span>
        ))}
      </div>
      <details className="mt-4 text-sm">
        <summary className="link inline-block cursor-pointer">Show as table</summary>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink-200 text-left text-ink-900">
                <th className="py-2 font-semibold">Day</th>
                <th className="py-2 text-right font-semibold">Packages</th>
                <th className="py-2 text-right font-semibold">Recovery</th>
              </tr>
            </thead>
            <tbody>
              {data
                .filter((d) => d.packagesKobo || d.recoveryKobo)
                .reverse()
                .map((d) => (
                  <tr key={d.date} className="border-b border-ink-100">
                    <td className="py-2">{day(d.date)}</td>
                    <td className="t-num py-2 text-right">{formatNaira(d.packagesKobo)}</td>
                    <td className="t-num py-2 text-right">{formatNaira(d.recoveryKobo)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** One-colour bars for "how many of each". */
export function CountBars({ rows, empty }: { rows: { label: string; count: number }[]; empty: string }) {
  if (!rows.length) return <p className="mt-4 text-ink-500">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ul className="mt-4 space-y-3.5">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="flex justify-between gap-3 text-[0.95rem]">
            <span className="truncate text-ink-700">{r.label}</span>
            <span className="t-num font-medium text-ink-900">{r.count}</span>
          </span>
          <span className="mt-1.5 block h-2 rounded-full bg-ink-100">
            <span className="block h-full rounded-full bg-chart-1" style={{ width: r.count ? `max(0.5rem, ${(r.count / max) * 100}%)` : 0 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
