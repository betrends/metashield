"use client";

// Shown over the dashboard when a client with a package has just added an
// account and it's saved under their protection (the add-account form sends
// them to /portal?added=<id>). A short celebration (shield pops in, check
// draws, confetti), then what happens next: our team checks it's live,
// then it shows as Protected. Motion is skipped for people who prefer less.

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

const CONFETTI = [
  { left: 8, delay: 0.05, color: "#10b981", dx: -30, rot: 220 },
  { left: 16, delay: 0.2, color: "#1e3a8a", dx: 20, rot: -180 },
  { left: 24, delay: 0.1, color: "#f59e0b", dx: -10, rot: 300 },
  { left: 33, delay: 0.3, color: "#34d399", dx: 26, rot: -260 },
  { left: 41, delay: 0.0, color: "#3b82f6", dx: -24, rot: 200 },
  { left: 50, delay: 0.25, color: "#10b981", dx: 8, rot: -320 },
  { left: 58, delay: 0.12, color: "#f59e0b", dx: -18, rot: 240 },
  { left: 66, delay: 0.35, color: "#1e3a8a", dx: 30, rot: -200 },
  { left: 74, delay: 0.08, color: "#34d399", dx: -12, rot: 280 },
  { left: 82, delay: 0.22, color: "#3b82f6", dx: 22, rot: -240 },
  { left: 90, delay: 0.15, color: "#10b981", dx: -26, rot: 260 },
  { left: 96, delay: 0.4, color: "#f59e0b", dx: 12, rot: -300 },
];

export function AccountAddedCelebration({
  handle,
  platform,
  accountId,
  riskyScore,
  onClose,
}: {
  handle: string;
  platform: string;
  accountId: string;
  riskyScore: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const steps = [
    { label: "Added", state: "done" as const },
    { label: "Checking it's live", state: "now" as const },
    { label: "Protected", state: "next" as const },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-[2px]" onClick={onClose}>
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-added-title"
      tabIndex={-1}
      onClick={(e) => e.stopPropagation()}
      className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-gradient-to-b from-emerald-50 via-surface to-surface px-6 pb-7 pt-10 text-center shadow-2xl ring-1 ring-emerald-200 focus:outline-none"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full text-ink-400 hover:bg-ink-100 hover:text-ink-700"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <div className="ms-added-confetti pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            style={
              {
                left: `${c.left}%`,
                background: c.color,
                "--delay": `${c.delay}s`,
                "--dx": `${c.dx}px`,
                "--rot": `${c.rot}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="ms-added-badge relative mx-auto h-24 w-24" aria-hidden="true">
        <span className="ms-added-ring" />
        <span className="ms-added-ring" style={{ animationDelay: "0.75s" }} />
        <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
            <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" fill="currentColor" fillOpacity="0.2" />
            <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path className="ms-added-check" d="m8.4 12.2 2.5 2.5 4.8-5.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>

      <h2 id="account-added-title" className="ms-added-rise mt-6 text-xl font-semibold text-ink-900" style={{ "--delay": "0.55s" } as React.CSSProperties}>
        {handle} is added for protection
      </h2>
      <p className="ms-added-rise mx-auto mt-2 max-w-sm text-sm text-ink-600" style={{ "--delay": "0.65s" } as React.CSSProperties}>
        Your package covers this {platform} account, including recovery at no extra cost. Our team is checking it&apos;s live, then it shows as{" "}
        <span className="font-semibold text-emerald-700">Protected</span>.
        {riskyScore ? " We saw some risk factors below and will go through them with you." : ""}
      </p>

      <ol className="ms-added-rise mx-auto mt-5 flex max-w-sm items-center justify-between gap-1" style={{ "--delay": "0.75s" } as React.CSSProperties}>
        {steps.map((s, i) => (
          <li key={s.label} className="flex flex-1 items-center gap-1">
            <span className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  s.state === "done"
                    ? "bg-emerald-500 text-white"
                    : s.state === "now"
                      ? "bg-surface text-emerald-700 ring-2 ring-emerald-500"
                      : "bg-ink-100 text-ink-400"
                }`}
              >
                {s.state === "done" ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m5 13 4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : s.state === "now" ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500 motion-reduce:animate-none" />
                ) : (
                  i + 1
                )}
              </span>
              <span className={`text-[11px] font-semibold leading-tight ${s.state === "next" ? "text-ink-400" : "text-ink-800"}`}>{s.label}</span>
            </span>
            {i < steps.length - 1 ? (
              <span className={`mb-5 h-0.5 w-6 shrink-0 rounded-full ${s.state === "done" ? "bg-emerald-400" : "bg-ink-200"}`} aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>

      <div className="ms-added-rise mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ "--delay": "0.85s" } as React.CSSProperties}>
        <ButtonLink href={`/portal/accounts/${accountId}`}>View this account</ButtonLink>
        <Link href="/portal/accounts/new" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
          Add another account
        </Link>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="ms-added-rise mt-3 text-xs font-semibold text-ink-400 hover:text-ink-700"
        style={{ "--delay": "0.9s" } as React.CSSProperties}
      >
        Done
      </button>
    </div>
    </div>
  );
}
