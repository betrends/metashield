"use client";

// My Accounts: one list of every account the client has.
//   • Saved accounts show their status: Protected, Checking, Not covered,
//     Not active.
//   • Accounts they only ran a health check on show "Not protected", with
//     Protect (with a package) or Choose a package (without one).
// Each account appears once: a checked handle that's already saved isn't
// repeated, and only the latest check per handle is shown.

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { protectHealthCheck, type PortalAccount, type PortalHealthCheck } from "@/lib/portal/data";
import { accountStatus } from "@/lib/portal/account-status";
import { healthWithChecklist } from "@/lib/portal/checklist";
import { displayHandle, profileUrl } from "@/lib/portal/profile-links";
import { recoveryWhatsappUrl } from "@/lib/site-config";

export function PlatformIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("instagram")) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f58529] sm:h-12 sm:w-12 via-[#dd2a7b] to-[#8134af] text-white">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
        </svg>
      </span>
    );
  }
  if (p.includes("facebook")) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1877f2] text-white sm:h-12 sm:w-12">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-xs font-bold text-brand-700">
      {platform.slice(0, 2).toUpperCase()}
    </span>
  );
}

// "2 days ago", "today" — when the account's health check was saved.
function checkedAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}


const norm = (h: string) => h.trim().replace(/^@/, "").toLowerCase();
const key = (platform: string, handle: string) => `${platform.toLowerCase()}|${norm(handle)}`;

function platformName(platform: string) {
  const p = platform.toLowerCase();
  return p.includes("instagram") ? "Instagram" : p.includes("facebook") ? "Facebook" : platform;
}

// Checked accounts that aren't saved yet: latest check per handle.
export function uncheckedSaved(accounts: PortalAccount[], checks: PortalHealthCheck[]): PortalHealthCheck[] {
  const saved = new Set(accounts.map((a) => key(a.platform, a.handle)));
  const savedIds = new Set(accounts.map((a) => a.id));
  const seen = new Set<string>();
  const out: PortalHealthCheck[] = [];
  for (const c of [...checks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const k = key(c.platform, c.handle);
    if (saved.has(k) || (c.accountId && savedIds.has(c.accountId)) || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}

export function AccountsList({
  accounts,
  checks,
  covered,
  hasPackage,
  doneCount,
  onChanged,
}: {
  accounts: PortalAccount[];
  checks: PortalHealthCheck[];
  covered: Set<string>;
  hasPackage: boolean;
  doneCount: number;
  onChanged: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const checkedOnly = uncheckedSaved(accounts, checks);

  async function protect(check: PortalHealthCheck) {
    setError(null);
    setBusyId(check.id);
    const result = await protectHealthCheck(check);
    setBusyId(null);
    if (result.ok) onChanged();
    else setError(result.message);
  }

  if (accounts.length === 0 && checkedOnly.length === 0) {
    return (
      <Card className="mt-4 flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-ink-500">No accounts yet. Run a health check to see how safe your account is.</p>
        <ButtonLink href="/portal/accounts/new" size="sm">
          Run an Account Health Check
        </ButtonLink>
      </Card>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      {accounts.map((account) => {
        const st = accountStatus(account, covered.has(account.id));
        const url = profileUrl(account.platform, account.handle);
        return (
          <Card key={account.id} className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5">
            <PlatformIcon platform={account.platform} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink-900">{platformName(account.platform)}</p>
              <p className="truncate text-sm text-ink-500">
                {displayHandle(account.platform, account.handle)}
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold text-brand-700 hover:text-brand-800">
                    Open ↗
                  </a>
                ) : null}
              </p>
            </div>
            <span
              title={st.hint ?? undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 max-sm:px-2 max-sm:text-[11px] ${st.cls}`}
            >
              <span aria-hidden="true" className="max-sm:hidden">◆</span>
              {st.label}
            </span>
            <div className="hidden w-40 text-sm md:block">
              <p className="font-medium text-ink-800">Health {healthWithChecklist(account.health, doneCount)}/100</p>
              {account.createdAt && <p className="text-xs text-ink-500">Last check: {checkedAgo(account.createdAt)}</p>}
            </div>
            <Link
              href={`/portal/accounts/${account.id}`}
              className="shrink-0 rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-semibold text-ink-900 transition-colors hover:border-brand-400 hover:bg-ink-50 sm:px-5"
            >
              View
            </Link>
          </Card>
        );
      })}

      {checkedOnly.map((check) => (
        <Card key={check.id} className="flex items-center gap-3 border-dashed px-4 py-4 sm:gap-4 sm:px-5">
          <PlatformIcon platform={check.platform} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-ink-900">{platformName(check.platform)}</p>
            <p className="truncate text-sm text-ink-500">{displayHandle(check.platform, check.handle)}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-600 ring-1 ring-ink-200 max-sm:px-2 max-sm:text-[11px]">
            <span aria-hidden="true" className="max-sm:hidden">◇</span>
            Not protected
          </span>
          <div className="hidden w-40 text-sm md:block">
            <p className="font-medium text-ink-800">Health {check.health}/100</p>
            <p className="text-xs text-ink-500">Checked {checkedAgo(check.createdAt)}</p>
          </div>
          {hasPackage ? (
            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => protect(check)}
              className="shrink-0 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 sm:px-5"
            >
              {busyId === check.id ? "Adding…" : "Protect"}
            </button>
          ) : (
            <Link
              href="/portal/billing"
              className="shrink-0 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:px-5"
            >
              Protect
            </Link>
          )}
        </Card>
      ))}

      {error ? <p className="px-1 text-sm font-medium text-risk-high">{error}</p> : null}

      {accounts.some((a) => a.verification === "pending" || a.verification === "rejected") || (checkedOnly.length > 0 && !hasPackage) ? (
        <div className="space-y-1.5 px-1 pt-1">
          {accounts.some((a) => a.verification === "pending") ? (
            <p className="text-xs text-ink-500">
              <span className="font-semibold text-brand-700">Checking:</span> we&apos;re confirming the account is active. It&apos;s protected as soon as we confirm, usually within a day.
            </p>
          ) : null}
          {accounts.some((a) => a.verification === "rejected") ? (
            <p className="text-xs text-ink-500">
              <span className="font-semibold text-risk-high">Not active:</span> we couldn&apos;t find the account active, so it isn&apos;t covered.{" "}
              <a href={recoveryWhatsappUrl("my account")} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
                Message us on WhatsApp
              </a>{" "}
              for a one-off recovery.
            </p>
          ) : null}
          {checkedOnly.length > 0 && !hasPackage ? (
            <p className="text-xs text-ink-500">
              <span className="font-semibold text-ink-700">Not protected:</span> accounts you&apos;ve checked. Choose a package to protect them.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
