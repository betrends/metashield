import Link from "next/link";
import { brandName } from "@/lib/site-config";

export function Logo({ byline, light = false }: { byline: string; light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-9 w-9" fill="none" stroke="#0c1c2f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="var(--color-brand-400)" stroke="none" />
        <path d="M16 6.5 8.5 9.5v5.8c0 4.8 3.1 8.7 7.5 10.2 4.4-1.5 7.5-5.4 7.5-10.2V9.5L16 6.5Z" />
        <path d="m12.8 15.9 2.4 2.4 4.3-4.6" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-display text-lg font-semibold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
          {brandName}
        </span>
        <span className={`mt-0.5 text-[11px] ${light ? "text-ink-300" : "text-ink-400"}`}>{byline}</span>
      </span>
    </Link>
  );
}
