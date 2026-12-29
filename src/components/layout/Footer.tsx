import Link from "next/link";
import { brandName, contact, footerNav, isHeavyRoute, RECOVERY_PATH, whatsappLink, type NavLink } from "@/lib/site-config";
import { Icon } from "@/components/site/Icon";
import { Logo } from "@/components/site/Logo";
import { ThemeToggleRow } from "@/components/ThemeToggle";

const columns: [string, NavLink[]][] = [
  ["Services", footerNav.services],
  ["Get started", footerNav.tools],
  ["Company", footerNav.company],
];

function FooterLink({ link, className = "" }: { link: NavLink; className?: string }) {
  return (
    <Link href={link.href} prefetch={isHeavyRoute(link.href) ? false : undefined} className={`transition-colors hover:text-white ${className}`}>
      {link.label}
    </Link>
  );
}

const reach = [
  { label: "WhatsApp", value: contact.whatsappDisplay, href: contact.whatsapp },
  { label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
  { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
];

export function Footer() {
  return (
    <footer className="ms-dark overflow-clip bg-ink-950 text-[0.95rem] text-ink-300">
      <div className="container-page pt-16 sm:pt-20">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[20rem_1fr]">
          <div>
            <Logo byline="by BetheTrendsNG" light />
            <p className="mt-5 max-w-xs leading-relaxed">Protection for Instagram, Facebook and Meta ad accounts, with recovery included.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={whatsappLink("Hello MetaShield, I need urgent help with my account.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-signal btn-sm"
              >
                <Icon name="alert" className="h-4.5 w-4.5" />
                Emergency
              </a>
              <Link href={RECOVERY_PATH} prefetch={false} className="btn btn-ghost-light btn-sm">
                Start recovery
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:flex md:justify-between">
            {columns.map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <p className="font-display font-medium text-white">{title}</p>
                <ul className="mt-3">
                  {links.map((link) => (
                    <li key={link.href}>
                      <FooterLink link={link} className="inline-block py-1.5" />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
            <div>
              <p className="font-display font-medium text-white">Talk to us</p>
              <dl className="mt-3">
                {reach.map((item) => (
                  <div key={item.label} className="py-1.5">
                    <dt className="sr-only">{item.label}</dt>
                    <dd>
                      <a
                        href={item.href}
                        className="transition-colors md:whitespace-nowrap hover:text-white"
                        {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {/* On narrow phones an email address breaks before the @. */}
                        {item.value.split(/(?=@)/).map((part, i) => (i ? [<wbr key="w" />, part] : part))}
                      </a>
                    </dd>
                  </div>
                ))}
                <div className="py-1.5">
                  <dt className="sr-only">Office</dt>
                  <dd>{contact.address}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <p>
              © {new Date().getFullYear()} {brandName}
            </p>
            {footerNav.legal.map((link) => (
              <FooterLink key={link.href} link={link} className="py-1.5" />
            ))}
            <a href="https://instagram.com/bethetrendsng" target="_blank" rel="noopener noreferrer" className="py-1.5 transition-colors hover:text-white">
              By BetheTrendsNG · <span className="italic">Aow</span>
            </a>
          </div>
          <ThemeToggleRow className="!w-40 !px-0 !font-normal hover:text-white" />
        </div>
        <p className="mt-5 text-sm leading-relaxed text-balance text-ink-300 md:text-center">
          {brandName} is an independent account-support service. It is not affiliated with or endorsed by Meta, Instagram, Facebook, TikTok or other
          platforms unless explicitly stated.
        </p>
      </div>
      <p
        aria-hidden="true"
        className="footer-word font-display mt-10 -mb-[0.2em] text-center text-[19.6vw] leading-none font-medium tracking-[-0.06em] whitespace-nowrap select-none"
      >
        {brandName}
      </p>
    </footer>
  );
}
