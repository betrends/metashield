"use client";

// Book (or move) this month's team check: pick a day and a time. Opens on
// the 1st of each month for clients with a protected account.

import { useEffect, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BrandLoader } from "@/components/BrandLoader";
import { fetchMonthlyChecks, type MonthlyChecksData } from "@/components/portal/MonthlyChecksCard";
import { BOOKING_TIMES, prettyDate, prettySlot, slotIso } from "@/lib/portal/monthly-checks";

function timeLabel(t: string) {
  const h = Number(t.slice(0, 2));
  return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
}

export default function BookTeamCheckPage() {
  const [data, setData] = useState<MonthlyChecksData | null | undefined>(undefined);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [booked, setBooked] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchMonthlyChecks().then((d) => {
      if (!cancelled) setData(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (data === undefined) return <BrandLoader size="page" label="Loading times…" />;

  if (!data?.ready || data.accounts.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <h1 className="text-lg font-semibold text-ink-900">Team checks come with a package</h1>
          <p className="mt-1 text-sm text-ink-600">Once an account is protected by your package, you can book a monthly team check here.</p>
          <ButtonLink href="/portal/billing" className="mt-4">
            See packages
          </ButtonLink>
        </Card>
      </div>
    );
  }

  if (data.booking?.status === "done") {
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <h1 className="text-lg font-semibold text-ink-900">This month&apos;s team check is done</h1>
          <p className="mt-1 text-sm text-ink-600">You can book next month&apos;s from the 1st.</p>
        </Card>
      </div>
    );
  }

  async function book() {
    if (!day || !time) return;
    setSaving(true);
    setError("");
    const slotAt = slotIso(day, time);
    const res = await fetch("/api/monthly-checks/booking", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slotAt, note }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setSaving(false);
    if (!res?.ok || !body?.ok) {
      setError(body?.error || "Couldn't book that time. Please try again.");
      return;
    }
    setBooked(slotAt);
  }

  if (booked) {
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <span className="inline-flex items-center rounded-full bg-risk-low-bg px-2.5 py-1 text-xs font-semibold text-risk-low ring-1 ring-risk-low/30">
            Booked
          </span>
          <h1 className="mt-3 text-xl font-semibold text-ink-900">Your team check is booked for {prettySlot(booked)}</h1>
          <p className="mt-1 text-sm text-ink-600">
            Lagos time. Our team will message you on WhatsApp at that time to go through your accounts with you. Keep your phone close and the accounts logged in.
          </p>
          <ButtonLink href="/portal" className="mt-5">
            Back to dashboard
          </ButtonLink>
        </Card>
      </div>
    );
  }

  const current = data.booking?.status === "booked" ? data.booking : null;

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink fallback="/portal">Back to dashboard</BackLink>
      <div className="mt-4">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          {current ? "Change your team check" : "Book your monthly team check"}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          {current
            ? `You're booked for ${prettySlot(current.slotAt)}. Pick a new time below.`
            : "Our team goes through each protected account with you on WhatsApp: security settings, Account Status and anything that looks risky. Takes about 15 minutes."}
        </p>
        <p className="mt-2 text-xs text-ink-500">
          Accounts: {data.accounts.map((a) => a.handle).join(", ")}
        </p>
      </div>

      <Card className="mt-5 p-5">
        <p className="text-sm font-semibold text-ink-900">Pick a day</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {data.bookingDays.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDay(d)}
              aria-pressed={day === d}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                day === d ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-800 ring-ink-200 hover:ring-brand-300"
              }`}
            >
              {prettyDate(d)}
            </button>
          ))}
        </div>

        <p className="mt-5 text-sm font-semibold text-ink-900">Pick a time (Lagos time)</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BOOKING_TIMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTime(t)}
              aria-pressed={time === t}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                time === t ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-800 ring-ink-200 hover:ring-brand-300"
              }`}
            >
              {timeLabel(t)}
            </button>
          ))}
        </div>

        <label className="mt-5 block text-sm font-semibold text-ink-900" htmlFor="team-check-note">
          Anything we should look at? <span className="font-normal text-ink-400">(optional)</span>
        </label>
        <textarea
          id="team-check-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="e.g. I got a strange login alert last week"
          className="mt-2 w-full rounded-xl border border-ink-200 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </Card>

      {error ? <p className="mt-4 text-sm font-medium text-risk-high">{error}</p> : null}
      <Button onClick={book} disabled={!day || !time || saving} className="mt-5">
        {saving ? "Booking…" : day && time ? `Book ${prettyDate(day)}, ${timeLabel(time)}` : "Book my team check"}
      </Button>
    </div>
  );
}
