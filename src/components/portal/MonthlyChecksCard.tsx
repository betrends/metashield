"use client";

// Dashboard card: this month's compliance check for each protected account
// (Check due / Overdue / Team reviewing / Passed / Needs attention), and the
// monthly team check booking, which opens on the 1st of each month.
// Hidden until the client has a protected account.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import {
  monthlyStateLabel,
  needsClientAction,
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

export function MonthlyChecksCard() {
  const [data, setData] = useState<MonthlyChecksData | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMonthlyChecks().then((d) => {
      if (!cancelled) setData(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data?.ready || data.accounts.length === 0) return null;

  const overdue = data.accounts.filter((a) => a.state.key === "overdue").length;
  const due = data.accounts.filter((a) => a.state.key === "due").length;
  const booking = data.booking;

  return (
    <Card className={`mt-4 p-5 ${overdue ? "border-risk-high/40" : due ? "border-risk-medium/40" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Monthly compliance check</h2>
          <p className="mt-0.5 text-sm text-ink-500">
            {overdue
              ? `${overdue === 1 ? "A check is" : `${overdue} checks are`} overdue. Please do ${overdue === 1 ? "it" : "them"} now.`
              : due
                ? "Answer 8 quick questions for each account. It takes about a minute."
                : "Every month on your package date, we check each protected account with you."}
          </p>
        </div>
        {overdue ? (
          <span className="inline-flex items-center rounded-full bg-risk-high-bg px-2.5 py-1 text-xs font-semibold text-risk-high ring-1 ring-risk-high/30">
            Overdue
          </span>
        ) : null}
      </div>

      <ul className="mt-4 divide-y divide-ink-100 rounded-2xl ring-1 ring-ink-100">
        {data.accounts.map((a) => {
          const s = monthlyStateLabel(a.state);
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                  <span className="truncate">{a.handle}</span>
                  <span className="text-xs font-normal text-ink-400">{a.platform}</span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${s.cls}`}>{s.label}</span>
                </p>
                <p className="mt-0.5 text-xs text-ink-500">{s.hint}</p>
              </div>
              {needsClientAction(a.state) ? (
                <ButtonLink href={`/portal/monthly-check/${a.id}`} size="sm">
                  Start check
                </ButtonLink>
              ) : null}
            </li>
          );
        })}
      </ul>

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
