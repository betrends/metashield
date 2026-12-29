"use client";

// Admin dashboard: the money and client numbers, failed payments, what
// needs the admin case by case, then trends, renewals, cases and team.
// Every number comes from /api/admin/dashboard (real rows, nothing invented).

import { MonthlyChecksStrip } from "@/components/admin/MonthlyChecksStrip";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PaymentStatusBadge } from "@/components/portal/PaymentStatusBadge";
import type { PaymentRecord } from "@/lib/portal/payments";
import type { CaseStage } from "@/lib/portal/mock-data";
import { formatNaira } from "@/lib/portal/case-fees";
import { CountBars, MoneyChart, type Day } from "@/components/admin/MoneyChart";
import { Icon } from "@/components/site/Icon";
import { BrandLoader } from "@/components/BrandLoader";
import {
  ActivityFeed,
  AllCaughtUp,
  BannerButton,
  GreetingBanner,
  PipelineBars,
  PRIORITY_STYLE,
  STAGE_STYLE,
  StatTile,
  greeting,
  timeAgo,
  type ActivityItem,
} from "@/components/admin/DashboardParts";

type NeedsAction = {
  paymentsToVerify: number;
  balancesOverdue: number;
  documentsToReview: number;
  unreadClientMessages: number;
  cancellationRequests: number;
};

type Stats = {
  totalClients: number;
  totalRequests: number;
  totalRequestsDeltaPct: number | null;
  recovered: number;
  inProgress: number;
  totalRevenueKobo: number;
  totalRevenueDeltaPct: number | null;
};

type RecentRequest = {
  id: string;
  clientName: string | null;
  clientEmail: string | null;
  platform: string;
  accountHandle: string;
  stage: string;
  paymentStatus: "unpaid" | "pending_review" | "paid" | "failed";
  payment: PaymentRecord;
  agentName: string | null;
  createdAt: string;
};

type AgentPerformance = {
  id: string;
  name: string;
  active: boolean;
  resolvedCount: number;
  inProgressCount: number;
  totalCount: number;
  successRate: number;
};

type Transaction = {
  id: string;
  kind: "case" | "subscription";
  label: string;
  clientName: string;
  amountKobo: number;
  createdAt: string;
};

type AttentionItem = {
  id: string;
  priority: "urgent" | "today";
  kind: "payment" | "overdue" | "message" | "documents" | "cancellation" | "unassigned";
  label: string;
  caseId: string | null;
  caseNo: string | null;
  clientName: string;
  stage: CaseStage | null;
  href: string;
  at: string;
};

type Dashboard = {
  needsAction?: NeedsAction;
  attention?: { items: AttentionItem[]; total: number };
  pipeline?: { stage: CaseStage; count: number }[];
  activity?: ActivityItem[];
  stats: Stats;
  daily: Day[];
  business: {
    activePackages: number;
    trials: number;
    monthlyRecurringKobo: number;
    protectedAccounts: number;
    accountsToVerify: number;
    openTickets: number;
    revenue30Kobo: number;
    revenue30DeltaPct: number | null;
    packages: { label: string; count: number }[];
  };
  failedPayments: { items: { id: string; kind: string; clientName: string; clientId: string; at: string }[]; total: number };
  renewalsDue: { items: { id: string; clientName: string; clientId: string; plan: string; renewsOn: string }[]; total: number };
  platformBreakdown: { platform: string; count: number }[];
  agentsPerformance: AgentPerformance[];
  recentRequests: RecentRequest[];
  recentTransactions: Transaction[];
};

const PROBLEM: Record<string, string> = {
  renewal_failed: "Card declined on renewal",
  checkout_failed: "Payment failed",
  checkout_unfinished: "Started paying, didn't finish",
  receipt_rejected: "Needs to send a new receipt",
};

const ACTION_BUTTON: Record<AttentionItem["kind"], string> = {
  payment: "Verify",
  overdue: "Open",
  message: "Reply",
  documents: "Review",
  cancellation: "Decide",
  unassigned: "Assign",
};

function delta(pct: number | null) {
  if (pct === null) return undefined;
  return `${pct >= 0 ? "↑" : "↓"} ${Math.abs(pct)}% on the 30 days before`;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const CARD = "dash-card";

export default function AdminDashboardPage() {
  const [data, setData] = useState<Dashboard | "loading" | "unauthorized" | "error">("loading");
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 403) {
        setData("unauthorized");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setNow(Date.now());
    } catch {
      setData((prev) => (prev === "loading" ? "error" : prev));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const interval = setInterval(load, 60_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  if (data === "unauthorized") {
    return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;
  }
  if (data === "loading") return <BrandLoader size="page" label="Loading dashboard…" />;
  if (data === "error") {
    return (
      <div className="rounded-[1.25rem] border border-ink-100 bg-surface p-8 text-center ">
        <p className="text-sm font-semibold text-ink-900">Couldn&apos;t load the dashboard.</p>
        <button onClick={load} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  const { stats, daily, business, failedPayments, renewalsDue, platformBreakdown, agentsPerformance, recentRequests, recentTransactions } = data;
  const n = data.needsAction;
  const attention = data.attention ?? { items: [], total: 0 };

  return (
    <div className="space-y-5 sm:space-y-6">
      <GreetingBanner
        now={now}
        title={greeting(new Date(now))}
        summary={attention.total === 0 ? "You're all caught up." : `${attention.total} thing${attention.total === 1 ? " needs" : "s need"} your attention.`}
        actions={
          <>
            <BannerButton href="/admin/payments" primary>
              Verify payments{n?.paymentsToVerify ? ` (${n.paymentsToVerify})` : ""}
            </BannerButton>
            <BannerButton href="/admin/cases">Recovery cases</BannerButton>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
        <StatTile label="Received, last 30 days" value={formatNaira(business.revenue30Kobo)} icon="card" hint={delta(business.revenue30DeltaPct)} href="/admin/payments" />
        <StatTile
          label="Monthly from packages"
          value={formatNaira(business.monthlyRecurringKobo)}
          icon="repeat"
          hint="Yearly plans spread over 12 months"
          href="/admin/subscriptions"
        />
        <StatTile
          label="Active packages"
          value={business.activePackages}
          icon="shield"
          hint={business.trials ? `Plus ${business.trials} on trial` : undefined}
          href="/admin/subscriptions"
        />
        <StatTile
          label="Protected accounts"
          value={business.protectedAccounts}
          icon="lock"
          hint={business.accountsToVerify ? `${business.accountsToVerify} to verify` : undefined}
          href="/admin/protected"
        />
        <StatTile label="Clients" value={stats.totalClients} icon="users" href="/admin/clients" />
        <StatTile label="Cases in progress" value={stats.inProgress} icon="clock" hint={`${stats.totalRequests} in total`} href="/admin/cases" />
        <StatTile label="Accounts recovered" value={stats.recovered} icon="check" href="/admin/cases" />
        <StatTile label="Open support tickets" value={business.openTickets} icon="ticket" href="/admin/support" />
      </section>

      {failedPayments.total ? (
        <section id="problems" className="dash-card !border-risk-high/35">
          <div className="flex items-start justify-between gap-3">
            <h2 className="flex items-center gap-2.5 text-lg font-semibold text-ink-900">
              <Icon name="alert" className="h-5.5 w-5.5 text-risk-high" />
              {failedPayments.total} payment{failedPayments.total === 1 ? "" : "s"} didn&apos;t go through
            </h2>
            <Link href="/admin/payments#problems" className="link shrink-0 text-sm">
              See all
            </Link>
          </div>
          <p className="mt-1 text-ink-600">These clients already see it in their dashboard. A message from you often settles it.</p>
          <ul className="mt-3 grid gap-x-8 md:grid-cols-2">
            {failedPayments.items.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-t border-ink-100 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink-900">{p.clientName}</span>
                  <span className="block text-sm text-ink-500">
                    {PROBLEM[p.kind] ?? "Payment problem"}, {timeAgo(p.at, now)}
                  </span>
                </span>
                <Link href={`/admin/clients/${p.clientId}`} className="btn btn-quiet btn-sm shrink-0">
                  Open client
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <MonthlyChecksStrip />

      <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        {/* Needs attention */}
        <section className={CARD}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-900">Needs your attention</h2>
            <span className="text-sm text-ink-500">Most urgent first</span>
          </div>
          {n ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  ["Payments", n.paymentsToVerify, "/admin/payments"],
                  ["Overdue", n.balancesOverdue, "/admin/payments"],
                  ["Documents", n.documentsToReview, "/admin/documents"],
                  ["Messages", n.unreadClientMessages, "/admin/messages"],
                  ["Cancellations", n.cancellationRequests, "/admin/cases"],
                ] as [string, number, string][]
              ).map(([label, count, href]) => (
                <Link
                  key={label}
                  href={href}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                    count ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200" : "bg-ink-50 text-ink-400 ring-1 ring-ink-100"
                  }`}
                >
                  {label} {count}
                </Link>
              ))}
            </div>
          ) : null}
          {attention.items.length === 0 ? (
            <AllCaughtUp text="Payments to verify, client messages, documents and requests will show up here." />
          ) : (
            <ul className="mt-2 divide-y divide-ink-100">
              {attention.items.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-3.5">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_STYLE[a.priority].dot}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">{a.label}</p>
                    <p className="mt-0.5 truncate text-sm text-ink-500">
                      {a.caseNo ? `#${a.caseNo} · ` : ""}
                      {a.clientName}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {a.stage ? (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STAGE_STYLE[a.stage]}`}>{a.stage}</span>
                      ) : null}
                      <span className="text-sm text-ink-500">{timeAgo(a.at, now)}</span>
                    </div>
                  </div>
                  <Link
                    href={a.href}
                    className="shrink-0 rounded-full bg-brand-400 px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-300"
                  >
                    {ACTION_BUTTON[a.kind]}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {attention.total > attention.items.length ? (
            <p className="mt-2 text-sm text-ink-500">
              + {attention.total - attention.items.length} more — use the counts above to see them all.
            </p>
          ) : null}
        </section>

        <div className="min-w-0 space-y-6">
          <section className={CARD}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink-900">Pipeline</h2>
              <Link href="/admin/cases" className="link text-sm">
                All requests
              </Link>
            </div>
            {data.pipeline ? <PipelineBars pipeline={data.pipeline} /> : null}
          </section>
          <section className={CARD}>
            <h2 className="text-lg font-semibold text-ink-900">Recent activity</h2>
            <ActivityFeed items={data.activity ?? []} now={now} empty="No case activity yet." />
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-[2fr_1fr]">
        <section className={CARD}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink-900">Money received</h2>
            <span className="text-sm text-ink-500">Last 30 days</span>
          </div>
          <div className="mt-3">
            <MoneyChart data={daily} />
          </div>
        </section>
        <section className={CARD}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink-900">Renewing this week</h2>
            <span className="t-num text-ink-500">{renewalsDue.total}</span>
          </div>
          {renewalsDue.items.length ? (
            <ul className="mt-2 divide-y divide-ink-100">
              {renewalsDue.items.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <Link href={`/admin/clients/${r.clientId}`} className="block truncate font-medium text-ink-900 hover:text-brand-700">
                      {r.clientName}
                    </Link>
                    <span className="text-sm text-ink-500">{r.plan}</span>
                  </span>
                  <span className="shrink-0 text-sm text-ink-700">{shortDate(r.renewsOn)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-ink-500">No renewals in the next 7 days.</p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2">
        <section className={CARD}>
          <h2 className="text-lg font-semibold text-ink-900">Packages in use</h2>
          <CountBars rows={business.packages} empty="No active packages yet." />
        </section>
        <section className={CARD}>
          <h2 className="text-lg font-semibold text-ink-900">Recovery cases by platform</h2>
          <CountBars rows={platformBreakdown.map((p) => ({ label: p.platform, count: p.count }))} empty="No cases yet." />
        </section>
      </div>

      {/* Recent requests */}
      <section className={CARD}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink-900">Recent recovery requests</h2>
          <Link href="/admin/cases" className="link text-sm">
            View all
          </Link>
        </div>
        {recentRequests.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">No recovery requests yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-ink-100">
            {recentRequests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/cases/${r.id}`}
                  className="-mx-2 flex flex-col gap-2 rounded-xl px-2 py-3 hover:bg-ink-50 md:flex-row md:items-center md:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                      {(r.clientName || r.clientEmail || "?").slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{r.clientName || r.clientEmail || "Unknown client"}</p>
                      <p className="truncate text-sm text-ink-500">
                        #{r.id.slice(0, 8).toUpperCase()} · {r.platform} · {r.accountHandle}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pl-12 md:pl-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        STAGE_STYLE[r.stage as CaseStage] ?? "bg-ink-100 text-ink-600"
                      }`}
                    >
                      {r.stage}
                    </span>
                    <PaymentStatusBadge payment={r.payment} />
                  </div>
                  <div className="flex items-center justify-between gap-3 pl-12 text-sm text-ink-500 md:w-44 md:justify-end md:pl-0">
                    <span className="truncate">{r.agentName || "Unassigned"}</span>
                    <span className="shrink-0">{shortDate(r.createdAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {/* Agents */}
        <section className={CARD}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-900">Agents</h2>
            <Link href="/admin/agent-dashboard" className="link text-sm">
              Agent view
            </Link>
          </div>
          {agentsPerformance.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">No agents yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-ink-100">
              {agentsPerformance.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/agent-dashboard?agent=${a.id}`} className="-mx-2 block rounded-xl px-2 py-3 hover:bg-ink-50">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                        {a.name[0]?.toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink-900">
                          {a.name}
                          {!a.active ? <span className="ml-1.5 text-xs font-normal text-ink-400">(inactive)</span> : null}
                        </p>
                        <p className="text-sm text-ink-500">
                          {a.resolvedCount} resolved · {a.inProgressCount} in progress
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-ink-900">{a.successRate}%</span>
                    </div>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <span className="block h-full rounded-full bg-accent-green" style={{ width: `${a.successRate}%` }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Payments */}
        <section className={CARD}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-900">Recent payments</h2>
            <Link href="/admin/payments" className="link text-sm">
              Payments
            </Link>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">No confirmed payments yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-ink-100">
              {recentTransactions.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      t.kind === "subscription" ? "bg-accent-blue-bg text-accent-blue" : "bg-accent-green-bg text-accent-green"
                    }`}
                  >
                    ₦
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{t.clientName}</p>
                    <p className="truncate text-sm text-ink-500">
                      {t.label} · {shortDate(t.createdAt)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-ink-900">{formatNaira(t.amountKobo)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
