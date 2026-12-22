// Shared frame for the signed-out password pages: logo, title, card.
import Link from "next/link";
import { brandName } from "@/lib/site-config";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-md">
      <div className="text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" fill="currentColor" fillOpacity="0.18" />
              <path d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-lg font-semibold text-ink-900">{brandName}</span>
        </Link>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink-900">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm text-ink-500">{subtitle}</p> : null}
      </div>
      <div className="mt-8 rounded-xl border border-ink-100 bg-surface p-6 shadow-sm shadow-ink-900/5">{children}</div>
    </div>
  );
}

export const authInputClass =
  "mt-1.5 w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";
