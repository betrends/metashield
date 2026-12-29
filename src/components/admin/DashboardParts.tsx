"use client";

// Building blocks shared by the admin and agent dashboards, so both look
// and behave the same: greeting banner, number tiles, stage pipeline,
// activity feed, and the stage/priority colours.

import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/site/Icon";
import type { Priority } from "@/lib/portal/agent-dashboard";
import type { CaseStage } from "@/lib/portal/mock-data";

export type ActivityItem = { caseId: string; caseNo: string; caseTitle: string; event: string; at: string };

export const STAGE_STYLE: Record<CaseStage, string> = {
  "New Lead": "bg-ink-100 text-ink-600",
  "Assessment Pending": "bg-ink-100 text-ink-600",
  "Payment Pending": "bg-accent-orange-bg text-accent-orange",
  "Documents Required": "bg-accent-blue-bg text-accent-blue",
  "Under Review": "bg-brand-100 text-brand-700",
  "Recovery Process": "bg-brand-400 text-on-brand",
  "Awaiting Platform Response": "bg-risk-medium-bg text-risk-medium",
  Resolved: "bg-accent-green-bg text-accent-green",
};
export const PROGRESS: CaseStage[] = [
  "Payment Pending",
  "Documents Required",
  "Under Review",
  "Recovery Process",
  "Awaiting Platform Response",
  "Resolved",
];
export const TONE: Record<string, string> = {
  success: "bg-risk-low-bg text-risk-low",
  warning: "bg-risk-medium-bg text-risk-medium",
  danger: "bg-risk-high-bg text-risk-high",
  neutral: "bg-ink-100 text-ink-600",
};
export const PRIORITY_STYLE: Record<Priority, { dot: string; label: string; chip: string }> = {
  urgent: { dot: "bg-risk-high", label: "Now", chip: "bg-risk-high-bg text-risk-high" },
  today: { dot: "bg-brand-500", label: "Today", chip: "bg-brand-50 text-brand-700" },
  waiting: { dot: "bg-ink-300", label: "Waiting", chip: "bg-ink-100 text-ink-500" },
  done: { dot: "bg-accent-green", label: "Done", chip: "bg-accent-green-bg text-accent-green" },
};

export function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function greeting(date: Date) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function StatTile({
  label,
  value,
  icon,
  alert = false,
  hint,
  href,
  onClick,
  className = "",
}: {
  label: string;
  value: number | string;
  icon: IconName;
  /** Draws the eye when the number needs action. */
  alert?: boolean;
  hint?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-2 text-sm leading-snug text-ink-600">
        {label}
        <Icon name={icon} className={`h-5 w-5 ${alert ? "text-signal-600" : "text-brand-600"}`} />
      </span>
      <span className="t-num mt-2 block text-[clamp(1.3rem,1rem+1.4vw,1.9rem)] leading-tight font-medium break-words text-ink-900">{value}</span>
      {hint ? <span className="mt-1 block text-sm leading-snug text-ink-500">{hint}</span> : null}
    </>
  );
  const cls = `dash-card !p-4 sm:!p-5 block h-full text-left transition-colors hover:!border-brand-300 ${className}`;
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={`${cls} flex flex-col [&>span:first-child]:w-full`}>
      {body}
    </button>
  );
}

export function PipelineBars({ pipeline }: { pipeline: { stage: CaseStage; count: number }[] }) {
  const max = Math.max(1, ...pipeline.map((p) => p.count));
  return (
    <ul className="mt-4 space-y-3">
      {pipeline.map((p) => (
        <li key={p.stage}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink-700">{p.stage}</span>
            <span className="font-semibold text-ink-900">{p.count}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
            <div
              className="h-full rounded-full bg-chart-1"
              style={{ width: `${p.count ? Math.max(6, (p.count / max) * 100) : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function GreetingBanner({
  now,
  title,
  summary,
  actions,
}: {
  now: number;
  title: string;
  summary: string;
  actions?: ReactNode;
}) {
  const today = new Date(now);
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-ink-500">{today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="dash-title mt-0.5">{title}</h1>
        <p className="mt-1.5 max-w-xl text-ink-600">{summary}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </section>
  );
}

export function BannerButton({ href, children, primary }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`btn btn-sm ${primary ? "btn-primary" : "btn-quiet"}`}
    >
      {children}
    </Link>
  );
}

export function CountBadge({ n }: { n: number }) {
  return n ? <span className="rounded-full bg-signal-400 px-1.5 py-0.5 text-xs font-bold text-on-brand">{n}</span> : null;
}

export function ActivityFeed({ items, now, empty }: { items: ActivityItem[]; now: number; empty: string }) {
  if (items.length === 0) return <p className="mt-4 text-sm text-ink-400">{empty}</p>;
  return (
    <ol className="mt-4 space-y-3.5 border-l border-ink-100 pl-4">
      {items.map((a, i) => (
        <li key={`${a.caseId}-${a.at}-${i}`} className="relative">
          <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-400 ring-4 ring-brand-50" />
          <p className="text-sm text-ink-800">{a.event}</p>
          <p className="text-sm text-ink-500">
            <Link href={`/admin/cases/${a.caseId}`} className="font-semibold text-brand-600 hover:underline">
              #{a.caseNo}
            </Link>{" "}
            · {timeAgo(a.at, now)}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function AllCaughtUp({ text }: { text: string }) {
  return (
    <div className="mt-6 flex flex-col items-center rounded-xl bg-accent-green-bg/50 px-4 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-green-bg text-accent-green">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="m8.5 12.2 2.4 2.4 4.6-4.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <p className="mt-3 text-sm font-semibold text-ink-900">All caught up</p>
      <p className="mt-1 text-sm text-ink-500">{text}</p>
    </div>
  );
}
