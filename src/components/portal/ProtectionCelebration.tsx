"use client";

// The two protection moments, shown over the dashboard:
//
//   "added"     — right after a client with a package adds an account
//                 (/portal?added=<id>). The shield draws itself and a light
//                 sweeps across it while the team checks it's live.
//   "protected" — the first time they open the dashboard after the team
//                 has verified the account. The shield fills green, light
//                 bursts out, a Protected badge stamps in and all three
//                 steps tick in turn.
//
// A deep navy card in light and dark mode. Motion is skipped for people
// who prefer less (the final state shows straight away).

import { useEffect, useRef } from "react";
import Link from "next/link";

type Variant = "added" | "protected";

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  angle: (360 / 14) * i + (i % 2 ? 8 : -4),
  dist: i % 3 === 0 ? 118 : i % 3 === 1 ? 96 : 132,
  size: i % 3 === 0 ? 10 : 7,
  delay: 1.0 + (i % 4) * 0.04,
  gold: i % 4 === 0,
}));

function v(name: string, value: string | number) {
  return { [name]: value } as React.CSSProperties;
}

export function ProtectionCelebration({
  variant,
  handle,
  platform,
  accountId,
  riskyScore = false,
  onClose,
}: {
  variant: Variant;
  handle: string;
  platform: string;
  accountId: string;
  riskyScore?: boolean;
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

  const done = variant === "protected";
  const steps = [
    { label: "Added", state: "done" as const, delay: done ? 1.45 : 1.2 },
    { label: done ? "Checked by our team" : "Checking it's live", state: done ? ("done" as const) : ("now" as const), delay: 1.65 },
    { label: "Protected", state: done ? ("done" as const) : ("next" as const), delay: 1.85 },
  ];

  return (
    <div className="msc-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-[#030817]/60 p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="protection-celebration-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`msc-card ms-dark relative max-h-[92vh] w-full max-w-[380px] overflow-y-auto overflow-x-hidden rounded-[28px] px-6 pb-6 pt-8 text-center text-white shadow-2xl ring-1 ring-white/10 focus:outline-none ${
          done ? "msc-card-protected" : "msc-card-added"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        {/* The shield stage */}
        <div className="relative mx-auto flex h-48 w-48 items-center justify-center" aria-hidden="true">
          <span className={`msc-halo ${done ? "msc-halo-protected" : "msc-halo-added"}`} />
          {done ? (
            <>
              <span className="msc-wave" style={v("--d", "1.0s")} />
              <span className="msc-wave" style={v("--d", "1.22s")} />
              {SPARKS.map((s, i) => (
                <span
                  key={i}
                  className={`msc-spark ${s.gold ? "msc-spark-gold" : ""}`}
                  style={{ ...v("--a", `${s.angle}deg`), ...v("--r", `${s.dist}px`), ...v("--d", `${s.delay}s`), width: s.size, height: s.size }}
                />
              ))}
            </>
          ) : null}

          <svg viewBox="0 0 120 132" className="msc-shield relative h-[124px] w-[112px] overflow-visible">
            <defs>
              <linearGradient id={`msc-fill-${variant}`} x1="0" y1="0" x2="0" y2="1">
                {done ? (
                  <>
                    <stop offset="0%" stopColor="#6ef0b9" />
                    <stop offset="55%" stopColor="#19c37d" />
                    <stop offset="100%" stopColor="#068a5a" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#7aa2ff" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#2a4fd0" stopOpacity="0.35" />
                  </>
                )}
              </linearGradient>
              <linearGradient id={`msc-line-${variant}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor={done ? "#a7f3d0" : "#b9ccff"} />
              </linearGradient>
              <clipPath id={`msc-clip-${variant}`}>
                <path d="M60 6 14 24v34c0 30 19.6 54.5 46 62 26.4-7.5 46-32 46-62V24L60 6Z" />
              </clipPath>
            </defs>
            {/* fill */}
            <path className="msc-fill" d="M60 6 14 24v34c0 30 19.6 54.5 46 62 26.4-7.5 46-32 46-62V24L60 6Z" fill={`url(#msc-fill-${variant})`} />
            {/* scanning light while checking */}
            {!done ? (
              <g clipPath={`url(#msc-clip-${variant})`}>
                <rect className="msc-scan" x="0" y="-30" width="120" height="30" fill="url(#msc-scan-grad)" />
                <defs>
                  <linearGradient id="msc-scan-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#bcd0ff" stopOpacity="0" />
                    <stop offset="80%" stopColor="#dbe6ff" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
                  </linearGradient>
                </defs>
              </g>
            ) : null}
            {/* outline draws itself */}
            <path
              className="msc-outline"
              pathLength={100}
              d="M60 6 14 24v34c0 30 19.6 54.5 46 62 26.4-7.5 46-32 46-62V24L60 6Z"
              fill="none"
              stroke={`url(#msc-line-${variant})`}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {done ? (
              <path className="msc-check" pathLength={100} d="m40 64 14 14 28-30" fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <g className="msc-dots">
                {[46, 60, 74].map((x, i) => (
                  <circle key={x} cx={x} cy="66" r="5" fill="#ffffff" style={v("--d", `${1.0 + i * 0.18}s`)} />
                ))}
              </g>
            )}
          </svg>
        </div>

        {/* Badge */}
        <div className="msc-badge mx-auto -mt-1 inline-flex" style={v("--d", done ? "1.15s" : "0.95s")}>
          {done ? (
            <span className="msc-shine relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-gradient-to-r from-[#19c37d] to-[#0ea56b] px-3.5 py-1.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m8.6 12.1 2.3 2.3 4.5-4.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Protected
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-[#cfdcff] ring-1 ring-white/15">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8fb0ff] opacity-70 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#8fb0ff]" />
              </span>
              Added · checking it&apos;s live
            </span>
          )}
        </div>

        <h2 id="protection-celebration-title" className="msc-rise mt-4 text-[1.35rem] font-semibold leading-snug" style={v("--d", done ? "1.25s" : "1.05s")}>
          {done ? (
            <>
              {handle} is now <span className="text-[#6ef0b9]">protected</span>
            </>
          ) : (
            <>{handle} is added for protection</>
          )}
        </h2>
        <p className="msc-rise mx-auto mt-2 max-w-[19rem] text-sm leading-relaxed text-white/70" style={v("--d", done ? "1.35s" : "1.15s")}>
          {done
            ? `Our team has checked this ${platform} account. It's covered by your package, including recovery at no extra cost if anything happens.`
            : `Your package covers this ${platform} account. Our team is checking it's live, then it becomes Protected.${riskyScore ? " We'll also go through the risk factors we spotted." : ""}`}
        </p>

        {/* Steps */}
        <ol className="mx-auto mt-6 flex max-w-[19rem] items-start">
          {steps.map((s, i) => (
            <li key={s.label} className="flex flex-1 items-start">
              <span className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    s.state === "done"
                      ? "msc-step-done bg-[#19c37d] text-white"
                      : s.state === "now"
                        ? "msc-step bg-white/10 text-white ring-2 ring-[#8fb0ff]"
                        : "msc-step bg-white/5 text-white/40 ring-1 ring-white/10"
                  }`}
                  style={v("--d", `${s.delay}s`)}
                >
                  {s.state === "done" ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path className="msc-tick" pathLength={100} d="m5 13 4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={v("--d", `${s.delay + 0.12}s`)} />
                    </svg>
                  ) : s.state === "now" ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#8fb0ff] motion-reduce:animate-none" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={`msc-label text-[11px] font-semibold leading-tight ${s.state === "next" ? "text-white/40" : "text-white/85"}`}
                  style={v("--d", `${s.delay}s`)}
                >
                  {s.label}
                </span>
              </span>
              {i < steps.length - 1 ? (
                <span className="relative mt-4 h-0.5 w-6 shrink-0 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                  {steps[i + 1].state !== "next" ? (
                    <span className="msc-line absolute inset-0 rounded-full bg-[#19c37d]" style={v("--d", `${steps[i + 1].delay - 0.12}s`)} />
                  ) : null}
                </span>
              ) : null}
            </li>
          ))}
        </ol>

        <div className="msc-rise mt-7 flex flex-col items-center gap-2.5" style={v("--d", done ? "2.0s" : "1.45s")}>
          <Link
            href={`/portal/accounts/${accountId}`}
            onClick={onClose}
            className="inline-flex w-full items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#0f1b42] shadow-lg shadow-black/20 transition-colors hover:bg-[#eef3ff] sm:w-auto"
          >
            View this account
          </Link>
          {done ? null : (
            <Link href="/portal/accounts/new" className="text-sm font-semibold text-[#b9ccff] hover:text-white">
              Add another account
            </Link>
          )}
          <button type="button" onClick={onClose} className="text-xs font-semibold text-white/50 hover:text-white">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
