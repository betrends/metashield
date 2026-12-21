"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { fetchAccounts, fetchHealthChecks, migratePendingLocalRecords, type PortalAccount, type PortalHealthCheck } from "@/lib/portal/data";
import { AccountsList } from "@/components/portal/AccountsList";
import { fetchChecklistDone } from "@/lib/portal/checklist";
import { BrandLoader } from "@/components/BrandLoader";
import { fetchSubscription, type ClientSubscription } from "@/lib/portal/subscriptions";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { AccountAllowance } from "@/components/portal/AccountAllowance";

export default function PortalAccountsPage() {
  const [accounts, setAccounts] = useState<PortalAccount[] | "loading">("loading");
  const [subscription, setSubscription] = useState<ClientSubscription | null>(null);
  const [doneCount, setDoneCount] = useState(0);
  const [checks, setChecks] = useState<PortalHealthCheck[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      await migratePendingLocalRecords();
      const [result, sub, done, history] = await Promise.all([
        fetchAccounts(),
        fetchSubscription().catch(() => null),
        fetchChecklistDone(),
        fetchHealthChecks(),
      ]);
      if (!cancelled) {
        setAccounts(result);
        setSubscription(sub);
        // The checklist (and its health boost) comes with a package.
        setDoneCount(sub && (sub.status === "active" || sub.status === "trial") ? done.size : 0);
        setChecks(history);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">My Accounts</h1>
          <p className="mt-1 text-sm text-ink-500">
            Every account you&apos;ve added or checked. Protected ones are covered by your package; tap View for an
            account&apos;s full score breakdown.
          </p>
        </div>
        <ButtonLink href="/portal/accounts/new" size="sm">
          Add an Account
        </ButtonLink>
      </div>

      {accounts !== "loading" ? (
        <div className="mt-6 mb-2">
          <AccountAllowance accounts={accounts} subscription={subscription} />
        </div>
      ) : null}

      {accounts === "loading" ? (
        <BrandLoader label="Loading your accounts…" />
      ) : (
        <AccountsList
          accounts={accounts}
          checks={checks}
          covered={coveredAccountIds(accounts, subscription)}
          hasPackage={!!subscription && (subscription.status === "active" || subscription.status === "trial")}
          doneCount={doneCount}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
