"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { AccountsList } from "@/components/portal/AccountsList";
import { ProtectionCelebration } from "@/components/portal/ProtectionCelebration";
import { HealthRing } from "@/components/portal/HealthRing";
import { CountUp } from "@/components/ui/CountUp";
import {
  autoProtectFromHistory,
  fetchAccounts,
  fetchCases,
  fetchHealthChecks,
  migratePendingLocalRecords,
  type PortalAccount,
  type PortalCase,
  type PortalHealthCheck,
} from "@/lib/portal/data";
import { fetchSubscription, type ClientSubscription } from "@/lib/portal/subscriptions";
import { createClient } from "@/lib/supabase/client";
import { BrandLoader } from "@/components/BrandLoader";
import { recoveryWhatsappUrl } from "@/lib/site-config";
import { getPlan } from "@/lib/portal/billing";
import { CHECKLIST_DO } from "@/lib/protection-steps";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { CHECKLIST_TOTAL, fetchChecklistDone, healthWithChecklist } from "@/lib/portal/checklist";
import type { InstagramStep } from "@/lib/instagram-links";
import { displayHandle } from "@/lib/portal/profile-links";

export default function PortalOverviewPage() {
  const [accounts, setAccounts] = useState<PortalAccount[] | "loading">("loading");
  const [cases, setCases] = useState<PortalCase[] | "loading">("loading");
  const [subscription, setSubscription] = useState<ClientSubscription | null | "loading">("loading");
  const [userName, setUserName] = useState<string>("");
  const [checklistDone, setChecklistDone] = useState<Set<InstagramStep>>(new Set());
  const [healthChecks, setHealthChecks] = useState<PortalHealthCheck[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  // Just added an account under their package (the add-account form sends
  // them here with ?added=<id>): celebrate it once, then tidy the address.
  const [addedId, setAddedId] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("added");
    if (!id) return;
    // Reading the address bar is only possible after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddedId(id);
    window.history.replaceState(null, "", "/portal");
  }, []);

  // "Now protected" pop-up: the first visit after the team verifies an
  // account (within 2 weeks of it), once per account on this device.
  const CELEBRATED = "ms-celebrated-";
  const [celebrated, setCelebrated] = useState<{ seen: Set<string>; since: number } | null>(null);
  useEffect(() => {
    const seen = new Set<string>();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(CELEBRATED)) seen.add(k.slice(CELEBRATED.length));
      }
    } catch {
      // No storage: show it this visit only.
    }
    // Only knowable in the browser, after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCelebrated({ seen, since: Date.now() - 14 * 24 * 60 * 60 * 1000 });
  }, []);
  function markCelebrated(id: string) {
    try {
      localStorage.setItem(CELEBRATED + id, "1");
    } catch {
      // ignore
    }
    setCelebrated((c) => (c ? { ...c, seen: new Set(c.seen).add(id) } : c));
  }

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        if (user) {
          const name =
            (user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
            user.email?.split("@")[0] ||
            "";
          setUserName(name);
        }
      });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      await migratePendingLocalRecords();
      const [accountsResult, casesResult, subscriptionResult, doneResult, checksResult] = await Promise.all([
        fetchAccounts(),
        fetchCases(),
        fetchSubscription(),
        fetchChecklistDone(),
        fetchHealthChecks(),
      ]);
      if (cancelled) return;
      setHealthChecks(checksResult);
      // Has a package but nothing protected yet (e.g. the package was
      // switched on by the team): protect the accounts they've checked.
      const hasPackage =
        !!subscriptionResult && (subscriptionResult.status === "active" || subscriptionResult.status === "trial");
      if (hasPackage && accountsResult.length === 0 && checksResult.some((c) => !c.accountId) && reloadKey === 0) {
        const added = await autoProtectFromHistory().catch(() => [] as string[]);
        if (added.length && !cancelled) {
          setReloadKey((k) => k + 1);
          return;
        }
      }
      setChecklistDone(doneResult);
      setAccounts(accountsResult);
      setCases(casesResult);
      setSubscription(subscriptionResult);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (accounts === "loading" || cases === "loading" || subscription === "loading") {
    return <BrandLoader size="page" label="Loading your dashboard…" />;
  }

  // "active" = paid package; "trial" = free first month (protection on,
  // free recovery starts after the first payment).
  const isPaid = subscription?.status === "active";
  const inFreeMonth = subscription?.status === "trial";
  const isProtected = isPaid || inFreeMonth;
  const planShort = subscription ? getPlan(subscription.planId).name.replace(/^MetaShield\s+/, "") : "";
  const renewDate = subscription?.renewsOn
    ? new Date(subscription.renewsOn).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";
  // Health goes up as checklist steps are ticked (lib/portal/checklist.ts)
  // — the checklist comes with a package, so only then.
  const doneCount = isProtected ? checklistDone.size : 0;
  // Protected accounts if there are any; otherwise the latest check of each
  // account in their check history.
  const latestChecks = healthChecks.filter(
    (c, i) => healthChecks.findIndex((d) => d.handle === c.handle && d.platform === c.platform) === i,
  );
  const scored: { health: number }[] = accounts.length > 0 ? accounts : latestChecks;
  const hasScore = scored.length > 0;
  const baseHealth = hasScore ? Math.round(scored.reduce((sum, a) => sum + a.health, 0) / scored.length) : 0;
  const averageHealth = healthWithChecklist(baseHealth, doneCount);
  const checklistBoost = averageHealth - baseHealth;
  const covered = coveredAccountIds(accounts, subscription);

  return (
    <div>
      {/* Welcome */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-900 sm:text-[1.75rem]">
            {userName ? `Welcome back, ${userName}` : "Welcome back"} <span aria-hidden="true">✨</span>
          </h1>
          <p className="mt-1 text-sm text-ink-500">Here&apos;s the status of your protected accounts.</p>
        </div>
      </div>

      {/* Summary: protected accounts, plan, status */}
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
        <Link href="/portal/accounts" className="ms-settle group" style={{ "--i": 0 } as React.CSSProperties}>
          <Card className="flex h-full flex-col items-center gap-1.5 !px-2 !py-3.5 text-center transition-colors group-hover:border-brand-300 sm:flex-row sm:items-center sm:gap-4 sm:!p-5 sm:text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100 sm:h-12 sm:w-12">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]">
                <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.7" />
                <path d="M5 20c1-3.6 4-5.2 7-5.2s6 1.6 7 5.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-600 sm:text-sm">
                Protected<span className="hidden sm:inline"> accounts</span>
              </p>
              <p className="text-2xl font-semibold leading-tight text-ink-900 sm:mt-0.5 sm:text-3xl">
                <CountUp value={covered.size} />
              </p>
            </div>
          </Card>
        </Link>
        <Link href="/portal/billing" className="ms-settle group" style={{ "--i": 1 } as React.CSSProperties}>
          <Card className="flex h-full flex-col items-center gap-1.5 !px-2 !py-3.5 text-center transition-colors group-hover:border-brand-300 sm:flex-row sm:items-center sm:gap-4 sm:!p-5 sm:text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100 sm:h-12 sm:w-12">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]">
                <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-600 sm:text-sm">Plan</p>
              <p className="truncate text-base font-semibold leading-tight text-ink-900 sm:mt-0.5 sm:text-xl">{isProtected ? planShort : "None yet"}</p>
              <p className="text-[11px] leading-snug text-ink-500 sm:text-xs">
                {isProtected
                  ? inFreeMonth
                    ? `Free trial${renewDate ? ` · ends ${renewDate}` : ""}`
                    : renewDate
                      ? `Renews ${renewDate}`
                      : "No renewal needed"
                  : (
                    <>
                      <span className="sm:hidden">Pick one →</span>
                      <span className="hidden sm:inline">Choose a package →</span>
                    </>
                  )}
              </p>
            </div>
          </Card>
        </Link>
        <Card className="ms-settle flex h-full flex-col items-center gap-1.5 !px-2 !py-3.5 text-center sm:flex-row sm:items-center sm:gap-4 sm:!p-5 sm:text-left" style={{ "--i": 2 } as React.CSSProperties}>
          {/* Ripples while protection is on. */}
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100 sm:h-12 sm:w-12 ${isPaid ? "ms-live" : ""}`}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]">
              <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="m8.5 12.2 2.4 2.4 4.6-4.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-600 sm:text-sm">Status</p>
            <span
              className={`mt-1 inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-tight ring-1 sm:gap-1.5 sm:rounded-full sm:px-2.5 sm:py-1 sm:text-xs ${
                isPaid
                  ? "ms-live-pill bg-risk-low-bg text-risk-low ring-risk-low/30"
                  : inFreeMonth
                    ? "bg-brand-50 text-brand-700 ring-brand-200"
                    : "bg-ink-100 text-ink-600 ring-ink-200"
              }`}
            >
              {isPaid ? <span aria-hidden="true" className="ms-live-dot" /> : <span aria-hidden="true" className="hidden sm:inline">◆</span>}
              {isPaid ? "Active" : inFreeMonth ? "Free trial" : "Not protected"}
            </span>
          </div>
        </Card>
      </div>

      {/* Protection checklist first, with account health as a ring beside it
          (ticking off the checklist is what raises the score). */}
      <Card className="ms-settle mt-4 !p-4 sm:!px-5" style={{ "--i": 3 } as React.CSSProperties}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          {!isProtected ? (
            <Link href="/portal/billing" className="group min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">Protect your accounts</p>
              <p className="mt-0.5 text-sm text-ink-600">
                Monthly checks, your protection checklist, and account recovery at no extra cost if anything happens.
                From ₦10,000/month (≈ $7).
              </p>
              <span className="mt-2.5 inline-flex rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white group-hover:bg-brand-700">
                Choose a package
              </span>
            </Link>
          ) : (
            <Link href="/portal/checklist" className="group min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="text-sm font-medium text-ink-600">Protection checklist</p>
                <p className="text-xs text-brand-700 group-hover:underline">
                  {doneCount === CHECKLIST_TOTAL ? "All done — well protected" : "Each step raises your health →"}
                </p>
              </div>
              <p className="mt-1 text-2xl font-semibold text-ink-900">
                <CountUp value={doneCount} duration={700} delay={400} />
                <span className="text-sm font-normal text-ink-400"> of {CHECKLIST_TOTAL} done</span>
              </p>
              <div className="mt-2 flex gap-1.5" aria-hidden="true">
                {CHECKLIST_DO.map((step) => {
                  const k = CHECKLIST_DO.filter((x) => checklistDone.has(x.ig)).findIndex((x) => x.ig === step.ig);
                  return (
                    <span key={step.ig} className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100">
                      {k >= 0 ? (
                        <span className="ms-bar-fill block h-full w-full rounded-full bg-risk-low" style={{ "--k": k } as React.CSSProperties} />
                      ) : null}
                    </span>
                  );
                })}
              </div>
            </Link>
          )}
          <div className="border-t border-ink-100 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <HealthRing
              size="sm"
              score={hasScore ? averageHealth : null}
              hint={
                !hasScore
                  ? "Run a health check →"
                  : !isProtected
                    ? "From your latest health check"
                    : checklistBoost > 0
                      ? `+${checklistBoost} from your checklist`
                      : "Tick off your checklist to raise it"
              }
            />
          </div>
        </div>
      </Card>

      {/* My Accounts */}
      <div className="ms-settle mt-10" style={{ "--i": 4 } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink-900">My Accounts</h2>
          <ButtonLink href="/portal/accounts/new" size="sm">
            + Add Account
          </ButtonLink>
        </div>
        <AccountsList
          accounts={accounts}
          checks={healthChecks}
          covered={covered}
          hasPackage={isProtected}
          doneCount={doneCount}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      </div>

      {/* Recovery — handled on WhatsApp */}
      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-green-800">Locked out of an account?</p>
          <p className="mt-0.5 text-sm text-ink-700">
            Recovery is handled on WhatsApp.{" "}
            {isPaid ? "Your package covers it for your registered accounts." : "With a paid package, there's no recovery fee."}
            {cases.length > 0 ? (
              <>
                {" "}
                <Link href="/portal/cases" className="font-semibold text-brand-700 underline">
                  View cases ({cases.length})
                </Link>
              </>
            ) : null}
          </p>
        </div>
        <a
          href={recoveryWhatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-full bg-[#25D366] px-4 py-2 text-center text-sm font-bold text-white hover:bg-[#1fb957]"
        >
          Start recovery
        </a>
      </div>

      {(() => {
        const added = addedId ? accounts.find((a) => a.id === addedId) : undefined;
        if (added) {
          return (
            <ProtectionCelebration
              variant="added"
              handle={displayHandle(added.platform, added.handle)}
              platform={added.platform}
              accountId={added.id}
              riskyScore={added.health < 50}
              onClose={() => setAddedId(null)}
            />
          );
        }
        const nowProtected = celebrated
          ? accounts.find(
              (a) =>
                a.verification === "verified" &&
                a.verifiedAt &&
                Date.parse(a.verifiedAt) >= celebrated.since &&
                covered.has(a.id) &&
                !celebrated.seen.has(a.id),
            )
          : undefined;
        return nowProtected ? (
          <ProtectionCelebration
            variant="protected"
            handle={displayHandle(nowProtected.platform, nowProtected.handle)}
            platform={nowProtected.platform}
            accountId={nowProtected.id}
            onClose={() => markCelebrated(nowProtected.id)}
          />
        ) : null;
      })()}
    </div>
  );
}
