"use client";

// Monthly compliance checks across all protected accounts, and monthly team
// check bookings. The team:
//   • reviews each submitted check: open the profile, confirm it's still
//     live (Passed), or note a problem (Needs attention, shown to the client)
//   • follows up on Overdue checks (14+ days) on WhatsApp
//   • does booked team checks and marks them Done or Missed

import { useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { prettyDate, prettySlot } from "@/lib/portal/monthly-checks";

type Client = { userId: string; name: string; email: string | null };
type Item = {
  checkId: string | null;
  accountId: string;
  handle: string;
  platform: string;
  profileUrl: string | null;
  dueOn: string;
  state: { key: string; daysLate?: number };
  submittedAt: string | null;
  flagged: { id: string; text: string }[];
  teamNote: string | null;
  client: Client;
};
type Booking = {
  id: string;
  month: string;
  slotAt: string;
  status: string;
  clientNote: string | null;
  teamNote: string | null;
  client: Client;
  accounts: string[];
};
type Data = {
  ready: boolean;
  today: string;
  counts: { protected: number; review: number; flagged: number; overdue: number; due: number; issues: number; passed: number; bookingsUpcoming: number };
  review: Item[];
  overdue: Item[];
  due: Item[];
  issues: Item[];
  bookings: Booking[];
};

function AccountLink({ item }: { item: Item }) {
  return item.profileUrl ? (
    <a href={item.profileUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-900 hover:text-brand-600">
      {item.handle} <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <span className="font-semibold text-ink-900">{item.handle}</span>
  );
}

export default function AdminMonthlyChecksPage() {
  const [data, setData] = useState<Data | "loading" | "unauthorized" | "error" | "not_ready">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [noting, setNoting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/monthly-checks", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 403) return setData("unauthorized");
        if (!res.ok) return setData("error");
        const d = (await res.json()) as Data;
        setData(d.ready ? d : "not_ready");
      })
      .catch(() => setData("error"));
  }, [reloadKey]);

  async function act(url: string, body: object, key: string) {
    setBusy(key);
    setActionError(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) {
        const b = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(b?.error && !/_/.test(b.error) ? b.error : "Couldn't save that. Please try again.");
      }
      setNoting(null);
      setNote("");
      setReloadKey((k) => k + 1);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (data === "loading") return <BrandLoader label="Loading monthly checks…" />;
  if (data === "unauthorized") return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;
  if (data === "not_ready")
    return (
      <div>
        <h1 className="text-2xl font-semibold text-ink-900">Monthly checks</h1>
        <p className="mt-2 text-sm text-ink-600">Run the monthly checks SQL (migration 027) in Supabase to switch this on.</p>
      </div>
    );
  if (data === "error") return <p className="text-sm text-risk-high">Couldn&apos;t load monthly checks. Refresh to try again.</p>;

  const upcoming = data.bookings.filter((b) => b.status === "booked");
  const pastBookings = data.bookings.filter((b) => b.status !== "booked");

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink-900">Monthly checks</h1>
      <p className="mt-1 text-sm text-ink-500">
        Each protected account gets a compliance check every month on the client&apos;s package date. Clients answer 8 questions; you
        confirm the account is still live and follow up on any &quot;No&quot;.
      </p>

      {/* Totals */}
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          { label: "Waiting for your review", value: data.counts.review, tone: data.counts.review ? "text-brand-700" : "text-ink-900" },
          { label: "Overdue (14+ days)", value: data.counts.overdue, tone: data.counts.overdue ? "text-risk-high" : "text-ink-900" },
          { label: "Due, not done yet", value: data.counts.due, tone: "text-ink-900" },
          { label: "Team checks booked", value: data.counts.bookingsUpcoming, tone: "text-ink-900" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-ink-500">{s.label}</p>
            <p className={`mt-1 text-3xl font-semibold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {actionError ? <p className="mt-4 text-sm font-medium text-risk-high">{actionError}</p> : null}

      {/* Review */}
      <section className="mt-8">
        <h2 className="text-base font-semibold text-ink-900">Waiting for your review ({data.review.length})</h2>
        <p className="mt-0.5 text-sm text-ink-500">
          Open the profile. If it&apos;s live and nothing needs fixing, tap Passed. If something&apos;s wrong, tap Problem and say what (the client sees your note).
        </p>
        {data.review.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-500">Nothing to review.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {data.review.map((r) => (
              <div key={r.accountId} className={`rounded-xl border bg-white px-4 py-3 ${r.flagged.length ? "border-risk-medium/40" : "border-ink-100"}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <AccountLink item={r} />
                      <span className="text-xs text-ink-400">{r.platform}</span>
                      {r.flagged.length ? (
                        <span className="rounded-full bg-risk-medium-bg px-2 py-0.5 text-[11px] font-semibold text-risk-medium ring-1 ring-risk-medium/30">
                          {r.flagged.length} &quot;No&quot;
                        </span>
                      ) : (
                        <span className="rounded-full bg-risk-low-bg px-2 py-0.5 text-[11px] font-semibold text-risk-low ring-1 ring-risk-low/30">All yes</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {r.client.name}
                      {r.client.email ? ` · ${r.client.email}` : ""} · due {prettyDate(r.dueOn)}
                    </p>
                  </div>
                  {r.checkId ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy === r.checkId}
                        onClick={() => act(`/api/admin/monthly-checks/${r.checkId}`, { action: "confirm" }, r.checkId!)}
                        className="rounded-full bg-risk-low px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                      >
                        Passed ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoting(noting === r.checkId ? null : r.checkId);
                          setNote("");
                        }}
                        className="rounded-full border border-risk-high/40 px-3.5 py-1.5 text-xs font-bold text-risk-high hover:bg-risk-high-bg"
                      >
                        Problem
                      </button>
                    </div>
                  ) : null}
                </div>
                {r.flagged.length ? (
                  <ul className="mt-2 space-y-1 border-t border-ink-100 pt-2">
                    {r.flagged.map((f) => (
                      <li key={f.id} className="text-xs text-ink-700">
                        <span className="font-semibold text-risk-high">No:</span> {f.text}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {noting && noting === r.checkId ? (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-ink-100 pt-3">
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={500}
                      placeholder="What needs fixing? (the client sees this)"
                      className="min-w-0 flex-1 rounded-lg border border-ink-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!note.trim() || busy === r.checkId}
                      onClick={() => act(`/api/admin/monthly-checks/${r.checkId}`, { action: "issue", note }, r.checkId!)}
                      className="rounded-full bg-risk-high px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Save problem
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Overdue */}
      <section className="mt-8">
        <h2 className="text-base font-semibold text-ink-900">Overdue ({data.overdue.length})</h2>
        <p className="mt-0.5 text-sm text-ink-500">Not done 14+ days after the due date. Message the client on WhatsApp.</p>
        {data.overdue.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-500">No overdue checks.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-ink-100 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-50 text-xs text-ink-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Account</th>
                  <th className="px-4 py-2 font-medium">Client</th>
                  <th className="px-4 py-2 font-medium">Was due</th>
                  <th className="px-4 py-2 font-medium">Late</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.overdue.map((r) => (
                  <tr key={r.accountId}>
                    <td className="px-4 py-2.5">
                      <AccountLink item={r} /> <span className="text-xs text-ink-400">{r.platform}</span>
                    </td>
                    <td className="px-4 py-2.5 text-ink-700">
                      {r.client.name}
                      {r.client.email ? <span className="block text-xs text-ink-400">{r.client.email}</span> : null}
                    </td>
                    <td className="px-4 py-2.5 text-ink-700">{prettyDate(r.dueOn)}</td>
                    <td className="px-4 py-2.5 font-semibold text-risk-high">{r.state.daysLate} days</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Team check bookings */}
      <section className="mt-8">
        <h2 className="text-base font-semibold text-ink-900">Team check bookings ({upcoming.length})</h2>
        <p className="mt-0.5 text-sm text-ink-500">
          Clients book from the 1st of each month. At the time, message them on WhatsApp and go through each account, then mark it done.
        </p>
        {upcoming.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-500">No team checks booked.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {upcoming.map((b) => (
              <div key={b.id} className="rounded-xl border border-ink-100 bg-white px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">
                      {prettySlot(b.slotAt)} <span className="font-normal text-ink-500">· {b.client.name}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {b.client.email ? `${b.client.email} · ` : ""}
                      {b.accounts.join(", ") || "No protected accounts now"}
                    </p>
                    {b.clientNote ? <p className="mt-1 text-xs text-ink-700">Their note: {b.clientNote}</p> : null}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy === b.id}
                      onClick={() => act(`/api/admin/monthly-checks/bookings/${b.id}`, { action: "done" }, b.id)}
                      className="rounded-full bg-risk-low px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      Done ✓
                    </button>
                    <button
                      type="button"
                      disabled={busy === b.id}
                      onClick={() => act(`/api/admin/monthly-checks/bookings/${b.id}`, { action: "missed" }, b.id)}
                      className="rounded-full border border-ink-200 px-3.5 py-1.5 text-xs font-bold text-ink-700 hover:bg-ink-50 disabled:opacity-50"
                    >
                      Missed
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {pastBookings.length ? (
          <p className="mt-3 text-xs text-ink-500">
            This month so far: {pastBookings.filter((b) => b.status === "done").length} done, {pastBookings.filter((b) => b.status === "missed").length} missed.
          </p>
        ) : null}
      </section>

      {/* Due + needs attention (for reference) */}
      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Due, not done yet ({data.due.length})</h2>
          <p className="mt-0.5 text-sm text-ink-500">Clients get an email on the day and a reminder after 7 days.</p>
          <ul className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-100 bg-white text-sm">
            {data.due.length === 0 ? <li className="px-4 py-3 text-ink-500">None.</li> : null}
            {data.due.map((r) => (
              <li key={r.accountId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span>
                  <AccountLink item={r} /> <span className="text-xs text-ink-400">{r.client.name}</span>
                </span>
                <span className="text-xs text-ink-500">due {prettyDate(r.dueOn)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink-900">Needs attention this month ({data.issues.length})</h2>
          <p className="mt-0.5 text-sm text-ink-500">Problems you noted. The client sees your note on their dashboard.</p>
          <ul className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-100 bg-white text-sm">
            {data.issues.length === 0 ? <li className="px-4 py-3 text-ink-500">None.</li> : null}
            {data.issues.map((r) => (
              <li key={r.accountId} className="px-4 py-2.5">
                <AccountLink item={r} /> <span className="text-xs text-ink-400">{r.client.name}</span>
                {r.teamNote ? <p className="mt-0.5 text-xs text-ink-600">{r.teamNote}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
