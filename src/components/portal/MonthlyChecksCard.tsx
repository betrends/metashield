"use client";

// Dashboard card: this month's compliance check, one check for all of the
// client's protected accounts (Check due / Overdue / Team reviewing / Passed /
// Needs attention), and the monthly team check booking, which opens on the
// 1st of each month. Hidden until the client has a protected account; the
// client can close it until next month's check.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import {
  monthlyPeriod,
  monthlyStateLabel,
  needsClientAction,
  overallMonthlyState,
  prettySlot,
  type MonthlyState,
  type TeamCheckBooking,
} from "@/lib/portal/monthly-checks";

export type MonthlyChecksData = {
  ready: boolean;
  accounts: { id: string; handle: string; platform: string; state: MonthlyState }[];
  booking: TeamCheckBooking | null;
  bookingDays: string[];
};

export async function fetchMonthlyChecks(): Promise<MonthlyChecksData | null> {
  const res = await fetch("/api/monthly-checks", { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  return (await res.json()) as MonthlyChecksData;
}

const HIDDEN_KEY = "ms-monthly-hidden";

export function MonthlyChecksCard() {
  const [data, setData] = useState<MonthlyChecksData | null>(null);
  // The client can close the card; it comes back when next month's check is due.
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    try {
      // Reading this device's choice is only possible after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHiddenFor(localStorage.getItem(HIDDEN_KEY));
    } catch {}
    fetchMonthlyChecks().then((d) => {
      if (!cancelled) setData(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data?.ready || data.accounts.length === 0) return null;
  const overall = overallMonthlyState(data.accounts.map((a) => a.state));
  if (!overall) return null;
  const period = monthlyPeriod(overall);
  if (hiddenFor === period) return null;

  const many = data.accounts.length > 1;
  const toDo = data.accounts.filter((a) => needsClientAction(a.state));
  const s = monthlyStateLabel(overall, many);
  const overdue = overall.key === "overdue";
  const booking = data.booking;

  function hide() {
    try {
      localStorage.setItem(HIDDEN_KEY, period);
    } catch {}
    setHiddenFor(period);
  }

  return (
    <Card className={`mt-4 p-5 ${overdue ? "border-risk-high/40" : overall.key === "due" ? "border-risk-medium/40" : ""}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink-900">
            Monthly compliance check
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${s.cls}`}>{s.label}</span>
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            {needsClientAction(overall)
              ? `${s.hint.replace(/ Takes about a minute\.$/, "")} One check covers ${
                  toDo.length > 1 ? (toDo.length === data.accounts.length ? `all ${toDo.length} accounts` : `${toDo.length} accounts`) : "your account"
                }: 8 quick questions, about a minute.`
              : s.hint}
          </p>
        </div>
        <button
          type="button"
          onClick={hide}
          aria-label="Close monthly check until next month"
          title="Hide until next month"
          className="-mr-1.5 -mt-1.5 shrink-0 rounded-full p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      {/* The accounts this check covers, as one row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-3">
        <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {(toDo.length ? toDo : data.accounts).map((a) => (
            <li key={a.id} className="inline-flex max-w-full items-center gap-1 rounded-full bg-ink-50 px-2.5 py-1 text-xs font-medium text-ink-700 ring-1 ring-ink-100">
              <span className="truncate">{a.handle}</span>
              <span className="shrink-0 text-ink-400">{a.platform}</span>
            </li>
          ))}
        </ul>
        {toDo.length ? (
          <ButtonLink href="/portal/monthly-check" size="sm" className="shrink-0">
            Start check
          </ButtonLink>
        ) : null}
      </div>

      {/* Monthly team check: bookable from the 1st of each month */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-100">
        <div className="min-w-[13rem] flex-1">
          <p className="text-sm font-semibold text-ink-900">Monthly team check</p>
          <p className="mt-0.5 text-xs text-ink-600">
            {!booking || booking.status === "cancelled"
              ? "Book a time this month for our team to go through your accounts with you."
              : booking.status === "booked"
                ? `Booked for ${prettySlot(booking.slotAt)} (Lagos time). We'll message you on WhatsApp.`
                : booking.status === "done"
                  ? `This month's team check is done.${booking.teamNote ? ` ${booking.teamNote}` : ""}`
                  : "You missed this month's team check. Book another time."}
          </p>
        </div>
        {!booking || booking.status === "cancelled" || booking.status === "missed" ? (
          <ButtonLink href="/portal/monthly-check/book" size="sm">
            Book my monthly team check
          </ButtonLink>
        ) : booking.status === "booked" ? (
          <Link href="/portal/monthly-check/book" className="text-sm font-semibold text-brand-700 hover:underline">
            Change time
          </Link>
        ) : (
          <span className="text-sm font-semibold text-risk-low">Done ✓</span>
        )}
      </div>
    </Card>
  );
}
