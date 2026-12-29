"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { NavItem } from "@/components/dash/DashShell";
import { Icon, type IconName } from "@/components/site/Icon";

type Client = { id: string; name: string | null; email: string; phone: string | null };
type Hit = { key: string; label: string; detail?: string; href: string; icon: IconName };

/** Jump to any page or client. Opens from the top bar, or with ⌘K / Ctrl+K. */
export function QuickSearch({ pages, clients: canSeeClients }: { pages: NavItem[]; clients: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(0);
  const [clients, setClients] = useState<Client[] | null>(null);

  function open() {
    if (dialog.current?.open) return;
    setQ("");
    setPicked(0);
    dialog.current?.showModal();
    if (canSeeClients) {
      fetch("/api/admin/clients")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setClients(d.clients ?? []))
        .catch(() => {});
    }
  }
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    const found = pages.filter((p) => p.label.toLowerCase().includes(term)).map((p) => ({ key: p.href, label: p.label, href: p.href, icon: p.icon }));
    if (!term) return found;
    const people = (clients ?? [])
      .filter((c) => c.name?.toLowerCase().includes(term) || c.email.toLowerCase().includes(term) || (digits.length > 3 && c.phone?.replace(/\D/g, "").includes(digits)))
      .slice(0, 6)
      .map((c) => ({ key: c.id, label: c.name || c.email, detail: c.name ? c.email : undefined, href: `/admin/clients/${c.id}`, icon: "user" as const }));
    return [...people, ...found];
  }, [q, pages, clients]);
  const current = Math.min(picked, hits.length - 1);

  function go(hit?: Hit) {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  }

  const hint = canSeeClients ? "Search clients and pages" : "Search pages";
  return (
    <>
      <button type="button" onClick={open} aria-label={hint} className="dash-icon-button lg:hidden">
        <Icon name="search" />
      </button>
      <button
        type="button"
        onClick={open}
        className="hidden h-10 w-full max-w-md items-center gap-3 rounded-full border border-ink-200 bg-canvas px-4 text-[0.95rem] text-ink-500 transition-colors hover:border-brand-400 lg:flex"
      >
        <Icon name="search" className="h-4.5 w-4.5 text-brand-600" />
        {hint}
        <kbd className="ml-auto rounded-md border border-ink-200 bg-surface px-1.5 py-0.5 font-sans text-xs text-ink-500">⌘K</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label={hint}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="quick-search mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-ink-100 bg-surface p-0 text-ink-900 shadow-(--shadow-lift) backdrop:bg-[#081422]/60"
      >
        <div className="flex items-center gap-3 border-b border-ink-100 px-5">
          <Icon name="search" className="h-5 w-5 text-brand-600" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPicked(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (hits.length) setPicked((current + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
              }
              if (e.key === "Enter") go(hits[current]);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="quick-search-list"
            aria-activedescendant={hits.length ? `quick-search-${current}` : undefined}
            aria-label={hint}
            placeholder={canSeeClients ? "Name, email, phone or page" : "Page"}
            className="h-15 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-500"
          />
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="dash-icon-button -mr-2">
            <Icon name="close" />
          </button>
        </div>
        <ul id="quick-search-list" role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto overscroll-contain p-2">
          {hits.map((hit, i) => (
            <li
              key={hit.key}
              id={`quick-search-${i}`}
              role="option"
              aria-selected={i === current}
              ref={i === current ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              onPointerMove={() => setPicked(i)}
              onClick={() => go(hit)}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 ${i === current ? "bg-brand-100" : ""}`}
            >
              <Icon name={hit.icon} className="h-5 w-5 shrink-0 text-brand-600" />
              <span className="min-w-0 flex-1 truncate font-medium">{hit.label}</span>
              {hit.detail ? <span className="truncate text-sm text-ink-600">{hit.detail}</span> : null}
            </li>
          ))}
          {hits.length ? null : <li className="px-4 py-10 text-center text-ink-600">Nothing matches that.</li>}
        </ul>
      </dialog>
    </>
  );
}
