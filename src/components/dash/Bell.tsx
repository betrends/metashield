"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/site/Icon";

export type BellItem = { id: string; icon: IconName; tone?: "alert" | "good"; title: string; body?: string; when?: string; href?: string | null; unread?: boolean };

/** The bell in the top bar. A sheet across the screen on phones. */
export function Bell({ items, count, onOpen, empty, footer }: { items: BellItem[]; count: number; onOpen?: () => void; empty: string; footer?: { label: string; href: string } }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={count ? `Notifications, ${count} new` : "Notifications"}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}
        className="dash-icon-button relative"
      >
        <Icon name="bell" />
        {count ? (
          <span className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-signal-400 px-1 text-[0.7rem] font-bold text-on-brand ring-2 ring-surface">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="fixed inset-x-3 top-[4.5rem] z-50 overflow-hidden rounded-2xl border border-ink-100 bg-surface shadow-(--shadow-lift) sm:absolute sm:inset-x-auto sm:top-13 sm:right-0 sm:w-96">
          <p className="border-b border-ink-100 px-4 py-3 font-semibold text-ink-900">Notifications</p>
          {items.length ? (
            <ul className="max-h-[min(26rem,60dvh)] divide-y divide-ink-100 overflow-y-auto overscroll-contain">
              {items.map((n) => {
                const body = (
                  <>
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                        n.tone === "alert" ? "bg-risk-high-bg text-risk-high" : n.tone === "good" ? "bg-risk-low-bg text-risk-low" : "bg-brand-50 text-brand-700"
                      }`}
                    >
                      <Icon name={n.icon} className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2 text-[0.95rem] font-semibold text-ink-900">
                        {n.title}
                        {n.unread ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-signal-400" aria-label="New" /> : null}
                      </span>
                      {n.body ? <span className="mt-0.5 line-clamp-2 block text-sm text-ink-600">{n.body}</span> : null}
                      {n.when ? <span className="mt-1 block text-xs text-ink-500">{n.when}</span> : null}
                    </span>
                  </>
                );
                const cls = "flex gap-3 px-4 py-3.5 hover:bg-ink-50";
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link href={n.href} onClick={() => setOpen(false)} className={cls}>
                        {body}
                      </Link>
                    ) : (
                      <div className={cls}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-ink-500">{empty}</p>
          )}
          {footer ? (
            <Link href={footer.href} onClick={() => setOpen(false)} className="block border-t border-ink-100 px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:bg-ink-50">
              {footer.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
