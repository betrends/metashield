// Building blocks for the public site. Usage rules are in DESIGN.md.
// Copy is passed in already translated.
import Link from "next/link";
import type { ReactNode } from "react";
import { isHeavyRoute, whatsappLink } from "@/lib/site-config";
import { Icon, type IconName } from "./Icon";
import { PlatformMark } from "./PlatformMark";

type ButtonTone = "primary" | "signal" | "quiet" | "ghost-light";

export function Action({
  href,
  children,
  tone = "primary",
  size,
  arrow = false,
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: ButtonTone;
  size?: "sm";
  arrow?: boolean;
  className?: string;
}) {
  const cls = `btn btn-${tone} ${size ? "btn-sm" : ""} ${className}`;
  const body = (
    <>
      {children}
      {arrow ? <Icon name="arrow" className="h-4 w-4" /> : null}
    </>
  );
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <Link href={href} prefetch={isHeavyRoute(href) ? false : undefined} className={cls}>
      {body}
    </Link>
  );
}

export function WhatsAppAction({
  message,
  children,
  tone = "signal",
  size,
  className,
}: {
  message: string;
  children: ReactNode;
  tone?: ButtonTone;
  size?: "sm";
  className?: string;
}) {
  return (
    <Action href={whatsappLink(message)} tone={tone} size={size} className={className}>
      <PlatformMark name="whatsapp" className="h-5 w-5 shrink-0" />
      {children}
    </Action>
  );
}

export function Band({
  id,
  tone = "plain",
  className = "",
  children,
}: {
  id?: string;
  tone?: "plain" | "tint" | "deep";
  className?: string;
  children: ReactNode;
}) {
  const bg = { plain: "", tint: "bg-brand-50", deep: "deep" }[tone];
  return (
    <section id={id} className={`py-16 sm:py-24 ${bg} ${className}`}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function Heading({
  title,
  children,
  center = false,
  className = "",
}: {
  title: ReactNode;
  children?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={`reveal max-w-2xl ${center ? "mx-auto text-center" : ""} ${className}`}>
      <h2 className="t-section">{title}</h2>
      {children ? <p className="t-lead mt-5">{children}</p> : null}
    </div>
  );
}

/** Top of every inner page: title and actions left, one visual right. */
export function PageHero({
  title,
  lead,
  actions,
  visual,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  visual?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="sky-wash -mt-20 pt-20">
      <div
        className={`container-page grid items-center gap-14 py-14 sm:py-20 ${
          visual ? "lg:grid-cols-[1.1fr_0.9fr]" : ""
        }`}
      >
        <div className={visual ? "" : "max-w-3xl"}>
          <h1 className="t-page rise">{title}</h1>
          {lead ? (
            <p className="t-lead rise mt-6 max-w-xl" style={{ "--d": 1 } as React.CSSProperties}>
              {lead}
            </p>
          ) : null}
          {actions ? (
            <div className="rise mt-9 flex flex-wrap gap-3" style={{ "--d": 2 } as React.CSSProperties}>
              {actions}
            </div>
          ) : null}
          {children}
        </div>
        {visual ? (
          <div className="rise" style={{ "--d": 2 } as React.CSSProperties}>
            {visual}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function Checks({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`space-y-3 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <Icon name="check" className="mt-1 h-4 w-4 text-brand-600" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Icon, title and text separated by rules. Use instead of a card grid. */
export function PointList({
  items,
  columns = 3,
}: {
  items: { icon: IconName; title: string; text: string }[];
  columns?: 2 | 3;
}) {
  return (
    <dl className={`grid gap-x-10 gap-y-10 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map((item) => (
        <div key={item.title} className="reveal border-t border-ink-200 pt-6">
          <Icon name={item.icon} className="h-7 w-7 text-brand-600" />
          <dt className="t-card mt-5">{item.title}</dt>
          <dd className="mt-2 leading-relaxed">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-ink-200 border-y border-ink-200">
      {items.map((item) => (
        <details key={item.q} className="faq">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5">
            <span className="t-card !text-lg">{item.q}</span>
            <Icon name="plus" className="plus h-5 w-5 text-brand-600" />
          </summary>
          <p className="max-w-2xl pb-6 leading-relaxed">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
