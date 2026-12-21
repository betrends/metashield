"use client";

// Health check history: every health check the client has run, newest
// first, grouped by date. My Accounts shows each account once (latest
// check); this page keeps the full record over time.

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { BrandLoader } from "@/components/BrandLoader";
import { PlatformIcon } from "@/components/portal/AccountsList";
import { fetchHealthChecks, type PortalHealthCheck } from "@/lib/portal/data";
import { displayHandle } from "@/lib/portal/profile-links";

function tone(score: number) {
  if (score >= 70) return { label: "Low risk", cls: "bg-risk-low-bg text-risk-low ring-risk-low/30" };
  if (score >= 40) return { label: "Medium risk", cls: "bg-risk-medium-bg text-risk-medium ring-risk-medium/30" };
  return { label: "High risk", cls: "bg-risk-high-bg text-risk-high ring-risk-high/30" };
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}

export default function HealthCheckHistoryPage() {
  const [checks, setChecks] = useState<PortalHealthCheck[] | "loading">("loading");

  useEffect(() => {
    let cancelled = false;
    fetchHealthChecks().then((c) => {
      if (!cancelled) setChecks(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Group by day, newest first (fetchHealthChecks is already newest first).
  const groups: { day: string; items: PortalHealthCheck[] }[] = [];
  if (checks !== "loading") {
    for (const c of checks) {
      const day = dayLabel(c.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(c);
      else groups.push({ day, items: [c] });
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Health check history</h1>
          <p className="mt-1 text-sm text-ink-600">Every health check you&apos;ve run, newest first.</p>
        </div>
        <ButtonLink href="/portal/accounts/new" size="sm">
          Run a health check
        </ButtonLink>
      </div>

      {checks === "loading" ? (
        <BrandLoader label="Loading your health checks…" />
      ) : checks.length === 0 ? (
        <Card className="mt-6 flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-ink-500">No health checks yet. Run one to see how safe your account is.</p>
          <ButtonLink href="/portal/accounts/new" size="sm">
            Run an Account Health Check
          </ButtonLink>
        </Card>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((g) => (
            <section key={g.day}>
              <h2 className="text-xs font-semibold text-ink-500">{g.day}</h2>
              <Card className="mt-2 divide-y divide-ink-100 !p-0">
                {g.items.map((c) => {
                  const t = tone(c.health);
                  return (
                    <div key={c.id} className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
                      <PlatformIcon platform={c.platform} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{displayHandle(c.platform, c.handle)}</p>
                        <p className="text-xs text-ink-500">
                          {c.platform} · {new Date(c.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 sm:inline-flex ${t.cls}`}>{t.label}</span>
                      <p className="w-16 shrink-0 text-right text-sm">
                        <span className="text-lg font-semibold text-ink-900">{c.health}</span>
                        <span className="text-ink-400">/100</span>
                      </p>
                    </div>
                  );
                })}
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
