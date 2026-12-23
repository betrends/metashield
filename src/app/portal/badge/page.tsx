"use client";

// Share your badge: protected clients download a "Protected by MetaShield"
// image for each protected account (square for posts, tall for stories),
// share it straight from their phone, or copy a line for their bio.

import { useEffect, useMemo, useState } from "react";
import { fetchAccounts, type PortalAccount } from "@/lib/portal/data";
import { fetchSubscription } from "@/lib/portal/subscriptions";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { displayHandle } from "@/lib/portal/profile-links";
import { BrandLoader } from "@/components/BrandLoader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type Format = "square" | "story";
const BIO_LINE = "🛡️ Protected by MetaShield · metashield.online";

export default function BadgePage() {
  const [accounts, setAccounts] = useState<PortalAccount[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [format, setFormat] = useState<Format>("square");
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAccounts().catch(() => [] as PortalAccount[]), fetchSubscription().catch(() => null)]).then(([all, sub]) => {
      if (cancelled) return;
      const covered = sub ? coveredAccountIds(all, sub) : new Set<string>();
      const mine = all.filter((a) => covered.has(a.id));
      setAccounts(mine);
      setPicked(mine[0]?.id ?? null);
    });
    try {
      const probe = new File([new Blob()], "x.png", { type: "image/png" });
      // Only knowable in the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    } catch {}
    return () => {
      cancelled = true;
    };
  }, []);

  const account = useMemo(() => accounts?.find((a) => a.id === picked) ?? null, [accounts, picked]);
  const src = account ? `/api/portal/badge?account=${encodeURIComponent(account.id)}&format=${format}` : "";

  async function share() {
    if (!account) return;
    setSharing(true);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `metashield-protected-${format}.png`, { type: "image/png" });
      await navigator.share({ files: [file], text: BIO_LINE });
    } catch {
      // Cancelled or not allowed: nothing to do.
    } finally {
      setSharing(false);
    }
  }

  async function copyBio() {
    try {
      await navigator.clipboard.writeText(BIO_LINE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  if (accounts === null) return <BrandLoader label="Loading…" />;

  if (!accounts.length || !account) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Your protection badge</h1>
        <Card className="mt-6 text-center">
          <p className="text-base font-semibold text-ink-900">Badges are for protected accounts</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
            Once an account is protected by your package, you can share a &ldquo;Protected by MetaShield&rdquo; badge for it here.
          </p>
          <ButtonLink href="/portal/billing" className="mt-5">
            Choose a package
          </ButtonLink>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Your protection badge</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-500">
        Show your followers and customers that your account is protected. Post it, add it to your story or pin it to your highlights.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Preview */}
        <div className="flex min-w-0 justify-center rounded-3xl bg-[#0b1638] p-4 sm:p-6">
          <div className={`relative w-full ${format === "story" ? "max-w-[300px] aspect-[9/16]" : "max-w-[520px] aspect-square"}`}>
            {!loaded ? (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/5">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" aria-hidden="true" />
              </div>
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={src}
              src={src}
              alt={`Protected by MetaShield badge for ${displayHandle(account.platform, account.handle)}`}
              onLoad={() => setLoaded(true)}
              className={`h-full w-full rounded-2xl object-contain shadow-2xl shadow-black/40 transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
            />
          </div>
        </div>

        {/* Controls */}
        <Card className="min-w-0 !p-5">
          {accounts.length > 1 ? (
            <>
              <p className="text-sm font-semibold text-ink-900">Account</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {accounts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setPicked(a.id);
                      setLoaded(false);
                    }}
                    className={`max-w-full truncate rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                      a.id === picked ? "bg-brand-600 text-white ring-brand-600" : "bg-surface text-ink-700 ring-ink-200 hover:ring-brand-300"
                    }`}
                  >
                    {displayHandle(a.platform, a.handle)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-ink-900">Account</p>
              <p className="mt-1 text-sm text-ink-600">
                {displayHandle(account.platform, account.handle)} · {account.platform}
              </p>
            </>
          )}

          <p className="mt-5 text-sm font-semibold text-ink-900">Size</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                ["square", "Post", "1080 × 1080"],
                ["story", "Story", "1080 × 1920"],
              ] as const
            ).map(([key, label, dims]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFormat(key);
                  setLoaded(false);
                }}
                className={`rounded-xl px-3 py-2.5 text-left ring-1 transition-colors ${
                  format === key ? "bg-brand-50 ring-brand-500" : "bg-surface ring-ink-200 hover:ring-brand-300"
                }`}
              >
                <span className="block text-sm font-semibold text-ink-900">{label}</span>
                <span className="block text-xs text-ink-500">{dims}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-2.5">
            <ButtonLink href={`${src}&download=1`} className="w-full">
              Download badge
            </ButtonLink>
            {canShare ? (
              <button
                type="button"
                onClick={share}
                disabled={sharing}
                className="w-full rounded-full border border-ink-200 bg-surface px-5 py-2.5 text-sm font-semibold text-ink-800 hover:border-brand-300 disabled:opacity-60"
              >
                {sharing ? "Opening…" : "Share to Instagram, WhatsApp…"}
              </button>
            ) : null}
          </div>

          <div className="mt-6 border-t border-ink-100 pt-5">
            <p className="text-sm font-semibold text-ink-900">Add it to your bio</p>
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-ink-50 px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-sm text-ink-700">{BIO_LINE}</span>
              <button type="button" onClick={copyBio} className="shrink-0 text-sm font-semibold text-brand-700 hover:text-brand-800">
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
