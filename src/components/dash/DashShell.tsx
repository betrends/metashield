"use client";

// The frame around both dashboards (client portal and admin): sidebar, top
// bar, slide-in menu and bottom tabs on phones. Looks live in the .dash*
// classes (src/styles/components.css).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BackLink } from "@/components/BackLink";
import { Icon, type IconName } from "@/components/site/Icon";
import { ThemeToggle, ThemeToggleRow } from "@/components/ThemeToggle";
import { brandName } from "@/lib/site-config";

export type NavItem = { label: string; short?: string; href: string; icon: IconName; count?: number };
export type NavGroup = { title?: string; items: NavItem[] };

const isActive = (path: string, href: string, home: string) => path === href || (href !== home && path.startsWith(`${href}/`));

function Count({ n }: { n?: number }) {
  if (!n) return null;
  return (
    <span className="ml-auto grid h-5.5 min-w-5.5 place-items-center rounded-full bg-signal-400 px-1.5 text-xs font-semibold text-on-brand">{n > 99 ? "99+" : n}</span>
  );
}

export function DashShell({
  home,
  label,
  groups,
  tabs,
  person,
  top,
  sidebarExtra,
  pinned,
  banner,
  exits,
  onLogout,
  children,
}: {
  home: string;
  label: string;
  groups: NavGroup[];
  /** Up to four links kept at the bottom of the screen on phones. */
  tabs: NavItem[];
  person: { name: string; detail: string };
  top?: { left?: ReactNode; right?: ReactNode };
  sidebarExtra?: ReactNode;
  /** Always in view above the name, for example the emergency button. */
  pinned?: ReactNode;
  banner?: ReactNode;
  exits: { label: string; href: string }[];
  onLogout: () => void;
  children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }
  // Opened from the home-screen icon there is no browser refresh button.
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    // Only knowable in the browser, after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStandalone(window.matchMedia("(display-mode: standalone)").matches);
  }, []);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const brand = (
    <Link href={home} className="flex min-w-0 items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/site-icon.svg" alt="" width={34} height={34} className="shrink-0 rounded-[0.6rem]" />
      <span className="min-w-0 leading-tight">
        <span className="font-display block truncate text-[1.05rem] font-semibold tracking-tight text-ink-900">{brandName}</span>
        <span className="block truncate text-xs text-ink-500">{label}</span>
      </span>
    </Link>
  );

  return (
    <div className="dash lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      {open ? <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-[#081422]/55 lg:hidden" /> : null}

      <aside
        id="dash-menu"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[19rem] max-w-[86vw] flex-col border-r border-ink-100 bg-surface transition-[translate,visibility] duration-250 lg:visible lg:sticky lg:top-0 lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:transition-none ${
          open ? "visible translate-x-0 shadow-(--shadow-lift)" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-5">
          {brand}
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="dash-icon-button lg:hidden">
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
          {groups.map((group, i) => (
            <div key={group.title ?? i} className={i ? "mt-5" : "mt-2"}>
              {group.title ? <p className="px-3 pb-1.5 text-sm text-ink-500">{group.title}</p> : null}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <Link key={item.href} href={item.href} aria-current={isActive(path, item.href, home) ? "page" : undefined} className="dash-nav">
                    <Icon name={item.icon} />
                    {item.label}
                    <Count n={item.count} />
                  </Link>
                ))}
              </div>
            </div>
          ))}
          {sidebarExtra ? <div className="mt-5 space-y-1.5">{sidebarExtra}</div> : null}
        </nav>
        <div className="shrink-0 border-t border-ink-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {pinned ? <div className="px-1 pb-3">{pinned}</div> : null}
          <div className="flex items-center gap-3 px-2 py-1.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800">
              {(person.name[0] ?? "M").toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-semibold text-ink-900">{person.name}</span>
              <span className="block truncate text-sm text-ink-500">{person.detail}</span>
            </span>
            <button type="button" onClick={onLogout} aria-label="Log out" title="Log out" className="dash-icon-button">
              <Icon name="logout" />
            </button>
          </div>
          <div className="mt-1 lg:hidden">
            <ThemeToggleRow className="rounded-xl text-ink-600 hover:bg-ink-50" />
          </div>
          {exits.map((exit) => (
            <Link key={exit.href} href={exit.href} prefetch={false} className="block rounded-xl px-3 py-2 text-sm text-ink-600 hover:bg-ink-50 hover:text-ink-900">
              {exit.label}
            </Link>
          ))}
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-ink-100 bg-surface/92 px-3 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-1 lg:hidden">
            {path !== home ? (
              <BackLink fallback={path.split("/").slice(0, -1).join("/") || home} className="dash-icon-button">
                <Icon name="back" />
                <span className="sr-only">Back</span>
              </BackLink>
            ) : null}
            {brand}
          </div>
          <div className="min-w-0 lg:flex-1">{top?.left}</div>
          <div className="flex shrink-0 items-center gap-0.5">
            {standalone ? (
              <button type="button" onClick={() => window.location.reload()} aria-label="Refresh" className="dash-icon-button">
                <Icon name="refresh" />
              </button>
            ) : null}
            <span className="hidden lg:block">
              <ThemeToggle className="text-ink-600 hover:bg-ink-50" />
            </span>
            {top?.right}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[84rem] px-4 pt-5 pb-28 sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
          {banner}
          {children}
        </main>
      </div>

      <nav
        aria-label="Quick links"
        className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-ink-100 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {tabs.map((tab) => (
          <Link key={tab.href} href={tab.href} aria-current={isActive(path, tab.href, home) ? "page" : undefined} className="dash-tab">
            <span className="relative">
              <Icon name={tab.icon} className="h-5.5 w-5.5" />
              {tab.count ? <span className="absolute -top-0.5 -right-1 h-2.5 w-2.5 rounded-full bg-signal-400 ring-2 ring-surface" /> : null}
            </span>
            {tab.short ?? tab.label}
          </Link>
        ))}
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="dash-menu" className="dash-tab">
          <Icon name="menu" className="h-5.5 w-5.5" />
          Menu
        </button>
      </nav>
    </div>
  );
}
