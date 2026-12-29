// Frame for every signed-out page: the form on one side, a calm brand panel
// on the other (hidden on phones and small tablets).
import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/site/Icon";
import { Logo } from "@/components/site/Logo";
import { PlatformTile } from "@/components/site/PlatformMark";
import { Shield3D } from "@/components/site/Shield3D";

const promises: { icon: IconName; text: string }[] = [
  { icon: "lock", text: "We never ask for your social media password" },
  { icon: "shield", text: "Two-step sign-in for your dashboard" },
  { icon: "headset", text: "A real person when you need one" },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas text-ink-600 lg:grid-cols-[1fr_1.05fr]">
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <Logo byline="by BetheTrendsNG" />
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-medium text-ink-600 hover:bg-brand-50 hover:text-ink-900">
            <Icon name="back" className="h-4 w-4" />
            Website
          </Link>
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</main>
      </div>
      <aside className="deep ms-dark m-3 hidden flex-col justify-between overflow-clip rounded-[2rem] p-10 lg:flex xl:p-14" aria-hidden="true">
        <Shield3D logos={(["instagram", "facebook", "tiktok", "messenger", "threads"] as const).map((n) => <PlatformTile key={n} name={n} />)} />
        <ul className="space-y-3.5">
          {promises.map((p) => (
            <li key={p.text} className="flex items-center gap-3 text-lg font-medium text-white">
              <Icon name={p.icon} className="h-5 w-5 text-brand-400" />
              {p.text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <>
      <h1 className="t-section">{title}</h1>
      {subtitle ? <p className="mt-3 text-lg leading-relaxed">{subtitle}</p> : null}
      <div className="mt-8">{children}</div>
    </>
  );
}

export function Notice({ tone, children }: { tone: "good" | "bad"; children: ReactNode }) {
  return (
    <p role={tone === "bad" ? "alert" : "status"} className={`flex gap-3 rounded-2xl px-4 py-3 text-ink-900 ${tone === "bad" ? "bg-risk-high-bg" : "bg-risk-low-bg"}`}>
      <Icon name={tone === "bad" ? "alert" : "check"} className={`mt-0.5 h-5 w-5 ${tone === "bad" ? "text-risk-high" : "text-risk-low"}`} />
      <span>{children}</span>
    </p>
  );
}
