"use client";

// Admin → Payments: transaction history of package payments. Each row is
// one time a package was paid for online (Paystack/Korapay checkout: card,
// bank transfer or USSD), or switched on by an admin
// (who should only do that after the money arrived).

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getPlan, isPlanId } from "@/lib/portal/billing";
import { BrandLoader } from "@/components/BrandLoader";

type PackagePayment = {
  id: string;
  at: string;
  userId: string;
  clientName: string | null;
  clientEmail: string | null;
  planId: string | null;
  amountKobo: number;
  status: string;
  method: "paystack" | "korapay" | "admin" | "unknown";
  reference: string | null;
  recordedBy: string | null;
  note: string | null;
};

type Filter = "all" | "card" | "admin";

function naira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString("en-NG")}`;
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function monthKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", month: "2-digit", year: "numeric" });
}

export function PackagePaymentsHistory() {
  const [rows, setRows] = useState<PackagePayment[] | "loading" | "error">("loading");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/package-payments", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { payments?: PackagePayment[] }) => {
        if (!cancelled) setRows(d.payments ?? []);
      })
      .catch(() => {
        if (!cancelled) setRows("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const list = Array.isArray(rows) ? rows : [];
  const paid = list.filter((p) => p.status === "paid");
  const thisMonth = monthKey(new Date().toISOString());
  const totals = useMemo(() => {
    const month = paid.filter((p) => monthKey(p.at) === thisMonth);
    return {
      monthKobo: month.reduce((s, p) => s + p.amountKobo, 0),
      monthCount: month.length,
      allKobo: paid.reduce((s, p) => s + p.amountKobo, 0),
      cardCount: paid.filter((p) => p.method === "paystack" || p.method === "korapay").length,
      adminCount: paid.filter((p) => p.method === "admin").length,
    };
  }, [paid, thisMonth]);

  const visible = list.filter((p) =>
    filter === "all" ? true : filter === "card" ? p.method === "paystack" || p.method === "korapay" : p.method === "admin",
  );

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">This month</p>
          <p className="mt-2 text-2xl font-semibold text-ink-900">{naira(totals.monthKobo)}</p>
          <p className="mt-1 text-xs text-ink-500">
            {totals.monthCount} payment{totals.monthCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">All time</p>
          <p className="mt-2 text-2xl font-semibold text-ink-900">{naira(totals.allKobo)}</p>
          <p className="mt-1 text-xs text-ink-500">
            {paid.length} payment{paid.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">How they paid</p>
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-600">Paid online (Paystack / Korapay)</span>
              <span className="font-semibold text-ink-900">{totals.cardCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-600">Switched on by admin</span>
              <span className="font-semibold text-ink-900">{totals.adminCount}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex rounded-lg border border-ink-200 p-1 sm:inline-flex">
        {(
          [
            ["all", "All"],
            ["card", "Paid online"],
            ["admin", "Switched on by admin"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${filter === key ? "bg-brand-600 text-white" : "text-ink-500 hover:bg-ink-50"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-ink-100 bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Package</th>
                <th className="px-5 py-3 font-medium">How</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows === "loading" ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                    <BrandLoader size="inline" label="Loading…" />
                  </td>
                </tr>
              ) : rows === "error" ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-risk-high">
                    Couldn&apos;t load payments. Refresh to try again.
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                    No package payments yet.
                  </td>
                </tr>
              ) : (
                visible.map((p) => (
                  <tr key={p.id} className="border-b border-ink-50 align-top last:border-b-0">
                    <td className="whitespace-nowrap px-5 py-3.5 text-ink-600">{when(p.at)}</td>
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/clients/${p.userId}`} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">
                        {p.clientName || "Unknown"}
                      </Link>
                      <p className="text-xs text-ink-400">{p.clientEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 text-ink-700">{p.planId && isPlanId(p.planId) ? getPlan(p.planId).name : (p.planId ?? "—")}</td>
                    <td className="px-5 py-3.5">
                      {p.method === "admin" ? (
                        <>
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            Switched on by admin
                          </span>
                          <p className="mt-1.5 text-xs text-ink-500">
                            {p.recordedBy}
                            {p.note ? ` · "${p.note}"` : ""}
                          </p>
                        </>
                      ) : p.method === "unknown" ? (
                        <span className="text-xs text-ink-400">Older record: no payment details saved</span>
                      ) : (
                        <>
                          <span className="rounded-full bg-risk-low-bg px-2.5 py-1 text-xs font-semibold text-risk-low">
                            Paid online · {p.method === "paystack" ? "Paystack" : "Korapay"}
                          </span>
                          {p.reference ? <p className="mt-1.5 text-xs text-ink-500">ref {p.reference}</p> : null}
                        </>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="font-semibold text-ink-900">{naira(p.amountKobo)}</span>
                      {p.status !== "paid" ? <p className="text-xs text-ink-400">{p.status}</p> : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-400">
        &ldquo;Paid online&rdquo; means the client paid through Paystack or Korapay checkout (card, bank transfer or USSD): the
        money goes to your Paystack/Korapay balance first. &ldquo;Switched on by admin&rdquo; means someone activated the package by
        hand in Clients → client → Package: check the money reached your bank for each one.
      </p>
    </div>
  );
}
