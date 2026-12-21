"use client";

// Account health as a ring that fills from empty to the score when the
// dashboard opens (e.g. 69 of 100). Colour follows the score: green 70+,
// amber 40–69, red below 40. Motion is skipped for people who prefer less.

import { useEffect, useState } from "react";
import Link from "next/link";
import { CountUp } from "@/components/ui/CountUp";

const R = 34;
const C = 2 * Math.PI * R;

function tone(score: number) {
  if (score >= 70) return "text-risk-low";
  if (score >= 40) return "text-risk-medium";
  return "text-risk-high";
}

export function HealthRing({
  score,
  hint,
  href = "/portal/accounts",
  size = "md",
}: {
  score: number | null;
  hint: string;
  href?: string;
  size?: "sm" | "md";
}) {
  const px = size === "sm" ? 64 : 84;
  // Start empty, then fill (the CSS transition animates it).
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score ?? 0));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const has = score !== null;
  return (
    <Link
      href={href}
      className={`group flex shrink-0 items-center gap-3 rounded-2xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${size === "sm" ? "" : "sm:flex-col sm:gap-1.5 sm:text-center"}`}
      aria-label={has ? `Account health ${score} out of 100. ${hint}` : `Account health not checked yet. ${hint}`}
    >
      <span className={`relative block shrink-0 ${has ? tone(score) : "text-ink-300"}`} style={{ width: px, height: px }}>
        <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="42" cy="42" r={R} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="8" />
          <circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - shown / 100)}
            className="transition-[stroke-dashoffset] duration-[1200ms] ease-out motion-reduce:transition-none"
          />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className={`${size === "sm" ? "text-lg" : "text-2xl"} font-semibold text-ink-900`}>{has ? <CountUp value={score} duration={1200} delay={0} /> : "—"}</span>
          {has && size === "md" ? <span className="mt-0.5 text-[10px] font-medium text-ink-400">/100</span> : null}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink-700 group-hover:text-ink-900">Account health</span>
        <span className="block max-w-[11rem] text-xs text-ink-500">{hint}</span>
      </span>
    </Link>
  );
}
