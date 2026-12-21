"use client";

import { useEffect, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { fetchAccount, fetchAccounts, type PortalAccount } from "@/lib/portal/data";
import { BrandLoader } from "@/components/BrandLoader";
import { CHECKLIST_TOTAL, fetchChecklistDone, healthWithChecklist } from "@/lib/portal/checklist";
import { fetchSubscription, type ClientSubscription } from "@/lib/portal/subscriptions";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { getPlan } from "@/lib/portal/billing";
import { displayHandle, profileUrl } from "@/lib/portal/profile-links";
import { accountStatus } from "@/lib/portal/account-status";

export default function PortalAccountDetailPage() {
  const params = useParams<{ id: string }>();
  const [account, setAccount] = useState<PortalAccount | null | undefined>(undefined);
  const [doneCount, setDoneCount] = useState(0);
  // Their package and whether it covers this account (null = still loading).
  const [cover, setCover] = useState<{ sub: ClientSubscription | null; covered: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAccount(params.id).then((result) => {
      if (!cancelled) setAccount(result);
    });
    // The checklist (and its health boost) comes with a package.
    Promise.all([fetchChecklistDone(), fetchSubscription().catch(() => null), fetchAccounts().catch(() => [] as PortalAccount[])]).then(
      ([done, sub, all]) => {
        const hasPackage = !!sub && (sub.status === "active" || sub.status === "trial");
        if (cancelled) return;
        setDoneCount(hasPackage ? done.size : 0);
        setCover({ sub: hasPackage ? sub : null, covered: hasPackage && coveredAccountIds(all, sub).has(params.id) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (account === undefined) {
    return <BrandLoader label="Loading account…" />;
  }

  if (account === null) {
    return (
      <div>
        <BackLink fallback="/portal/accounts" className="text-sm font-semibold text-ink-500 hover:text-ink-800">
          ← Back
        </BackLink>
        <p className="mt-6 text-sm text-ink-500">
          We couldn&apos;t find that account. It may have been removed or the link may be out of date.
        </p>
      </div>
    );
  }

  const nextStepCopy =
    account.level === "high"
      ? "This account is flagged high risk. Subscribe to Account Protection so we monitor it and step in before it turns into a restriction."
      : account.level === "medium"
        ? "A few areas need review. An Account Protection plan keeps this monitored monthly instead of a one-off check."
        : "It's healthy today — an Account Protection plan keeps it that way with ongoing monitoring.";

  return (
    <div>
      <BackLink fallback="/portal/accounts" className="text-sm font-semibold text-ink-500 hover:text-ink-800">
          ← Back
        </BackLink>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">{displayHandle(account.platform, account.handle)}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {account.platform}
            {profileUrl(account.platform, account.handle) ? (
              <a
                href={profileUrl(account.platform, account.handle) as string}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-3 font-semibold text-brand-700 hover:text-brand-800"
              >
                Open on {account.platform.toLowerCase().includes("instagram") ? "Instagram" : "Facebook"} ↗
              </a>
            ) : null}
          </p>
        </div>
        <RiskBadge level={account.level} />
      </div>

      {account.verification === "pending" || account.verification === "rejected" ? (
        (() => {
          const st = accountStatus(account, cover?.covered ?? false);
          return (
            <div
              className={`mt-5 rounded-2xl px-5 py-4 text-sm ring-1 ${
                st.key === "checking" ? "bg-brand-50 text-ink-700 ring-brand-200" : "bg-risk-high-bg text-ink-700 ring-risk-high/30"
              }`}
            >
              <span className={`font-semibold ${st.key === "checking" ? "text-brand-700" : "text-risk-high"}`}>{st.label}.</span> {st.hint}
            </div>
          );
        })()
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Overall score */}
        <Card className="flex flex-col items-center justify-center text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
            Account health
          </p>
          <p className="mt-3 text-5xl font-semibold text-ink-900">
            {healthWithChecklist(account.health, doneCount)}
            <span className="text-lg text-ink-400">/100</span>
          </p>
          <p className="mt-3 text-xs text-ink-500">
            {doneCount > 0
              ? `Assessment ${account.health} · +${healthWithChecklist(account.health, doneCount) - account.health} from your checklist (${doneCount} of ${CHECKLIST_TOTAL} done)`
              : "Tick off your protection checklist to raise it"}
          </p>
        </Card>

        {/* Category breakdown */}
        <Card className="lg:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
            Category breakdown
          </p>
          {account.categories ? (
            <div className="mt-4 space-y-3">
              {account.categories.map((cat) => (
                <div key={cat.label} className="flex items-center justify-between border-b border-ink-100 pb-3 last:border-b-0 last:pb-0">
                  <span className="text-sm text-ink-700">{cat.label}</span>
                  <RiskBadge level={cat.level} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-500">
              No category breakdown yet — run an Account Health Check on this account to get one.
            </p>
          )}
        </Card>
      </div>

      {/* What's next for this account — depends on their package */}
      {cover === null ? null : !cover.sub ? (
        <div className="mt-6 rounded-2xl bg-brand-50 p-6">
          <p className="text-sm font-semibold text-brand-800">Recommended next step</p>
          <p className="mt-1.5 text-sm text-ink-600">{nextStepCopy}</p>
          <ButtonLink href="/portal/billing" className="mt-4">
            Choose a package
          </ButtonLink>
        </div>
      ) : account.verification === "pending" || account.verification === "rejected" ? null : cover.covered ? (
        <div className="mt-6 rounded-2xl bg-risk-low-bg p-6">
          <p className="text-sm font-semibold text-risk-low">This account is protected</p>
          <p className="mt-1.5 text-sm text-ink-600">
            Covered by your {getPlan(cover.sub.planId).name} package, including recovery at no extra cost if anything happens.
            {doneCount < CHECKLIST_TOTAL
              ? ` Finish your protection checklist (${doneCount} of ${CHECKLIST_TOTAL} done) to raise its health.`
              : " Your protection checklist is complete."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {doneCount < CHECKLIST_TOTAL ? <ButtonLink href="/portal/checklist">Open protection checklist</ButtonLink> : null}
            <ButtonLink href="/portal/billing" variant="outline">
              Manage package
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl bg-risk-medium-bg p-6">
          <p className="text-sm font-semibold text-risk-medium">Not covered by your package</p>
          <p className="mt-1.5 text-sm text-ink-600">
            Your {getPlan(cover.sub.planId).name} package already covers as many {account.platform} accounts as it allows. Move to a bigger
            package to protect this one too.
          </p>
          <ButtonLink href="/portal/billing" className="mt-4">
            Compare packages
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
