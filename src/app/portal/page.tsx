"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { AccountsList } from "@/components/portal/AccountsList";
import { ProtectionCelebration } from "@/components/portal/ProtectionCelebration";
import { HealthRing } from "@/components/portal/HealthRing";
import { CountUp } from "@/components/ui/CountUp";
import { MonthlyChecksCard } from "@/components/portal/MonthlyChecksCard";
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

      {/* Protection status: one card that says where they stand */}
      {isProtected ? (
        <Link
          href="/portal/accounts"
          className="ms-settle ms-dark group mt-6 block overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_0%,#2d55c4_0%,#14275f_52%,#0c1842_100%)] p-5 text-white shadow-lg shadow-ink-900/20 ring-1 ring-white/10 sm:p-6"
          style={{ "--i": 0 } as React.CSSProperties}
        >
          <div className="flex items-center gap-4">
            <span className="ms-live ms-live-light relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/25">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="m8.5 12.2 2.4 2.4 4.6-4.9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xl font-semibold sm:text-2xl">
                {isPaid ? "You're protected" : "Free trial active"}
                <span aria-hidden="true" className="ms-live-dot text-[#7ee2b8]" />
              </p>
              <p className="mt-0.5 text-sm text-white/70">
                {planShort} package
                {renewDate ? ` · ${inFreeMonth ? "ends" : "renews"} ${renewDate}` : " · no renewal needed"}
              </p>
            </div>
            <span className="hidden shrink-0 text-sm font-semibold text-white/70 group-hover:text-white sm:inline">My accounts →</span>
          </div>
          {(() => {
            // "Being checked" and "Not covered" only show while they apply.
            const stats = [
              { label: "Protected", value: covered.size, tone: "text-white", always: true },
              { label: "Being checked", value: accounts.filter((x) => x.verification === "pending").length, tone: "text-[#b9ccff]", always: false },
              {
                label: "Not covered",
                value: accounts.filter((x) => x.verification !== "pending" && x.verification !== "rejected" && !covered.has(x.id)).length,
                tone: "text-[#ffd48a]",
                always: false,
              },
            ].filter((st) => st.always || st.value > 0);
            const cols = stats.length === 3 ? "grid-cols-3" : stats.length === 2 ? "grid-cols-2" : "grid-cols-1";
            return (
              <div className={`mt-5 grid ${cols} divide-x divide-white/10 rounded-2xl bg-white/[0.06] ring-1 ring-white/10`}>
                {stats.map((stat) => (
                  <div key={stat.label} className="px-2 py-3 text-center sm:py-4">
                    <p className={`text-2xl font-semibold leading-none sm:text-3xl ${stat.value ? stat.tone : "text-white/35"}`}>
                      <CountUp value={stat.value} />
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-white/60 sm:text-xs">{stat.label}</p>
                  </div>
                ))}
              </div>
            );
          })()}
        </Link>
      ) : (
        <Card className="ms-settle mt-6 !p-5 sm:!p-6" style={{ "--i": 0 } as React.CSSProperties}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-400 ring-1 ring-ink-200">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <path d="M12 8v5M12 16.2v.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xl font-semibold text-ink-900">Not protected yet</p>
                <p className="mt-0.5 text-sm text-ink-600">
                  A package protects your accounts and includes recovery at no extra cost. From ₦10,000/month (≈ $7).
                </p>
              </div>
            </div>
            <ButtonLink href="/portal/billing" className="shrink-0">
              Choose a package
            </ButtonLink>
          </div>
        </Card>
      )}

      {/* Monthly compliance check + team check booking (protected accounts only) */}
      {isProtected ? <MonthlyChecksCard /> : null}

      {/* Protection checklist first, with account health as a ring beside it
          (ticking off the checklist is what raises the score). */}
      <Card className="ms-settle mt-4 !p-4 sm:!px-5" style={{ "--i": 1 } as React.CSSProperties}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          {!isProtected ? (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink-600">Protection checklist</p>
              <p className="mt-1 text-sm text-ink-500">
                Six steps that make your accounts much harder to hack or restrict. Unlocks with a package.
              </p>
            </div>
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
      <div className="ms-settle mt-10" style={{ "--i": 2 } as React.CSSProperties}>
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
