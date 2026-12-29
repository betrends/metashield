"use client";

// Share your badge: protected clients download a "Protected by MetaShield"
// image for each protected account (square for posts, tall for stories),
// share it straight from their phone, or copy a line for their bio.

import { useEffect, useMemo, useState, type PointerEvent } from "react";
import { fetchAccounts, type PortalAccount } from "@/lib/portal/data";
import { fetchSubscription } from "@/lib/portal/subscriptions";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { displayHandle } from "@/lib/portal/profile-links";
import { BrandLoader } from "@/components/BrandLoader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type Format = "square" | "story";
type Look = "sky" | "midnight";
// Ready-made captions. They only say what every package really includes.
const captions = (handle: string) => [
  {
    label: "For followers",
    text: `${handle} is now protected by MetaShield. This account gets regular security checks, with a real team ready to help if anything goes wrong.\n\nIf you ever get a message from another page pretending to be us, please report it.\n\nProtect yours: metashield.online`,
  },
  {
    label: "For customers",
    text: `Your trust matters to us. ${handle} is protected by MetaShield, with monthly security checks and a recovery team behind it.\n\nThis is our real page. Please only order and pay through the details you find here.\n\nmetashield.online`,
  },
  {
    label: "Short",
    text: `${handle}, protected by MetaShield.\nmetashield.online`,
  },
];
const BIO_LINE = "🛡️ Protected by MetaShield · metashield.online";

export default function BadgePage() {
  const [accounts, setAccounts] = useState<PortalAccount[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [format, setFormat] = useState<Format>("square");
  const [look, setLook] = useState<Look>("sky");
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState<"caption" | "bio" | null>(null);
  const [captionIndex, setCaptionIndex] = useState(0);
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
  const src = account ? `/api/portal/badge?account=${encodeURIComponent(account.id)}&format=${format}&look=${look}` : "";

  // The badge leans towards the pointer, like a card in the hand.
  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const s = e.currentTarget.style;
    s.setProperty("--ry", `${(x - 0.5) * 14}deg`);
    s.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    s.setProperty("--gx", `${x * 100}%`);
    s.setProperty("--gy", `${y * 100}%`);
  }
  function settle(e: PointerEvent<HTMLDivElement>) {
    for (const v of ["--rx", "--ry"]) e.currentTarget.style.removeProperty(v);
  }

  const options = account ? captions(displayHandle(account.platform, account.handle)) : [];
  const caption = options[captionIndex]?.text ?? "";

  async function share() {
    if (!account) return;
    setSharing(true);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `metashield-protected-${look}-${format}.png`, { type: "image/png" });
      await navigator.share({ files: [file], text: caption });
    } catch {
      // Cancelled or not allowed: nothing to do.
    } finally {
      setSharing(false);
    }
  }

  async function copy(what: "caption" | "bio", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {}
  }

  if (accounts === null) return <BrandLoader label="Loading…" />;

  if (!accounts.length || !account) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="dash-title">Your protection badge</h1>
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
      <h1 className="dash-title">Your protection badge</h1>
      <p className="mt-1 max-w-2xl text-ink-600">
        Show followers and customers that your account is looked after. Post it, share it to your story or pin it to your highlights.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Preview */}
        <div className="badge-stage grid min-w-0 place-items-center overflow-clip rounded-3xl px-5 py-8 sm:p-12">
          <div
            onPointerMove={tilt}
            onPointerLeave={settle}
            className={`badge-card relative w-full ${format === "story" ? "aspect-[9/16] max-w-[19rem]" : "aspect-square max-w-[30rem]"}`}
          >
            {!loaded ? (
              <div className="absolute inset-0 flex items-center justify-center rounded-[1.75rem] bg-surface">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-ink-200 border-t-brand-600" aria-hidden="true" />
              </div>
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={src}
              src={src}
              alt={`Protected by MetaShield badge for ${displayHandle(account.platform, account.handle)}`}
              onLoad={() => setLoaded(true)}
              className={`h-full w-full rounded-[1.75rem] object-contain transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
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
                    aria-pressed={a.id === picked}
                    onClick={() => {
                      if (a.id === picked) return;
                      setPicked(a.id);
                      setLoaded(false);
                    }}
                    className={`max-w-full truncate rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                      a.id === picked ? "bg-brand-400 text-on-brand ring-brand-600" : "bg-surface text-ink-700 ring-ink-200 hover:ring-brand-300"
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

          <p className="mt-5 text-sm font-semibold text-ink-900">Look</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                ["sky", "Sky", "linear-gradient(150deg,#bfe3fe,#fff 55%,#62b8f7)"],
                ["midnight", "Midnight", "linear-gradient(150deg,#0c2440,#17598f 55%,#071423)"],
              ] as const
            ).map(([key, label, swatch]) => (
              <button
                key={key}
                type="button"
                aria-pressed={look === key}
                onClick={() => {
                  if (look === key) return;
                  setLook(key);
                  setLoaded(false);
                }}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-900 ring-1 transition-colors ${
                  look === key ? "bg-brand-50 ring-brand-500" : "bg-surface ring-ink-200 hover:ring-brand-300"
                }`}
              >
                <span aria-hidden="true" className="h-6 w-6 rounded-full border border-ink-200" style={{ background: swatch }} />
                {label}
              </button>
            ))}
          </div>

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
                aria-pressed={format === key}
                onClick={() => {
                  if (format === key) return;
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
            <a href={`${src}&download=1`} download className="btn btn-primary btn-sm w-full !min-h-11">
              Download badge
            </a>
            {canShare ? (
              <button
                type="button"
                onClick={share}
                disabled={sharing}
                className="btn btn-quiet btn-sm w-full !min-h-11"
              >
                {sharing ? "Opening…" : "Share"}
              </button>
            ) : null}
          </div>

          <div className="mt-6 border-t border-ink-100 pt-5">
            <p className="text-sm font-semibold text-ink-900">Caption</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {options.map((o, i) => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={i === captionIndex}
                  onClick={() => setCaptionIndex(i)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                    i === captionIndex ? "bg-brand-400 text-on-brand ring-brand-600" : "bg-surface text-ink-700 ring-ink-200 hover:ring-brand-300"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 rounded-xl bg-ink-50 px-3.5 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line text-ink-700">{caption}</p>
            <button type="button" onClick={() => copy("caption", caption)} className="btn btn-quiet btn-sm mt-2.5 w-full !min-h-11">
              {copied === "caption" ? "Caption copied" : "Copy caption"}
            </button>
            <span role="status" className="sr-only">
              {copied ? "Copied" : ""}
            </span>
          </div>

          <div className="mt-6 border-t border-ink-100 pt-5">
            <p className="text-sm font-semibold text-ink-900">Add it to your bio</p>
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-ink-50 px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-sm text-ink-700">{BIO_LINE}</span>
              <button type="button" onClick={() => copy("bio", BIO_LINE)} className="shrink-0 text-sm font-semibold text-brand-700 hover:text-brand-800">
                {copied === "bio" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
