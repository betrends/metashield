"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RECOVERY_PATH, servicesNav, whatsappLink } from "@/lib/site-config";
import { ThemeToggle, ThemeToggleRow } from "@/components/ThemeToggle";
import { Icon } from "@/components/site/Icon";
import { Logo } from "@/components/site/Logo";
import { PlatformMark } from "@/components/site/PlatformMark";

const mainNav = [
  { label: "Protection", href: "/account-protection" },
  { label: "Recovery", href: "/account-recovery" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Reviews", href: "/reviews" },
  { label: "Guides", href: "/resources" },
];

const mobileMore = [
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Reviews", href: "/reviews" },
  { label: "Guides", href: "/resources" },
  { label: "Security audit", href: "/#security-audit" },
  { label: "Contact", href: "/contact" },
];

const emergency = whatsappLink("Hello MetaShield, I need urgent help with my account.");

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the menu when the page changes (adjusted during render, which
  // avoids an extra pass; see react.dev/learn/you-might-not-need-an-effect).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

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

  return (
    <header className="sticky top-0 z-50 h-20 px-3 pt-3">
      <div className="mx-auto max-w-[80rem] rounded-3xl border border-ink-100 bg-surface/92 shadow-(--shadow-soft) backdrop-blur-xl">
        <div className="flex h-15 items-center gap-2 pr-2.5 pl-3.5 sm:gap-3 sm:pl-4">
          <Logo byline="by BetheTrendsNG" />

          <nav aria-label="Main" className="hidden flex-1 justify-center gap-0.5 xl:flex">
            {mainNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-2 text-[0.94rem] font-medium transition-colors ${
                    active ? "bg-brand-100 text-ink-900" : "text-ink-700 hover:bg-brand-50 hover:text-ink-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5 xl:ml-0">
            <ThemeToggle className="!hidden text-ink-700 hover:bg-brand-50 xl:!flex" />
            <Link
              href="/portal/login"
              prefetch={false}
              className="rounded-full px-2.5 py-2 text-[0.94rem] font-medium whitespace-nowrap text-ink-700 hover:bg-brand-50 sm:px-3"
            >
              Log in
            </Link>
            <Link href="/portal/login?mode=sign-up" prefetch={false} className="btn btn-primary btn-sm !hidden whitespace-nowrap sm:!inline-flex">
              Sign up
            </Link>
            <a href={emergency} target="_blank" rel="noopener noreferrer" className="btn btn-signal btn-sm !hidden whitespace-nowrap sm:!inline-flex">
              <Icon name="alert" className="h-4.5 w-4.5" />
              Emergency
            </a>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full text-ink-900 hover:bg-brand-50 xl:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
            </button>
          </div>
        </div>

        {open ? (
          <nav aria-label="Menu" className="max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain border-t border-ink-100 p-3 sm:p-4 xl:hidden">
            {servicesNav.map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-2xl px-3 py-3 hover:bg-brand-50">
                <span className="font-display text-xl font-medium text-ink-900">{item.label}</span>
                <span className="block text-sm text-ink-500">{item.description}</span>
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 border-t border-ink-100 pt-2 sm:grid-cols-3">
              {mobileMore.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 font-medium text-ink-700 hover:bg-brand-50"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <ThemeToggleRow className="mt-1 !text-base text-ink-700 hover:bg-brand-50" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href={RECOVERY_PATH} prefetch={false} className="btn btn-quiet">
                Start recovery
              </Link>
              <Link href="/portal/login?mode=sign-up" prefetch={false} className="btn btn-primary">
                Sign up
              </Link>
              <a href={emergency} target="_blank" rel="noopener noreferrer" className="btn btn-signal col-span-2">
                <PlatformMark name="whatsapp" className="h-5 w-5" />
                Emergency? Talk to a person
              </a>
            </div>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
