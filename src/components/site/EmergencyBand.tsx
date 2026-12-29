import type { T } from "@/lib/i18n/translate";
import { contact, whatsappLink } from "@/lib/site-config";
import { Icon } from "./Icon";
import { Action, WhatsAppAction } from "./ui";

const openers = [
  "My account was disabled",
  "I've been hacked",
  "Someone is impersonating me",
  "My ad account is restricted",
];

/** Closes every page: straight to a person on WhatsApp. */
export function EmergencyBand({ t, title, text }: { t: T; title?: string; text?: string }) {
  return (
    <section className="deep">
      <div className="container-page grid gap-14 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="reveal">
          <h2 className="t-page">{title ?? t("Account down? Talk to a real person.")}</h2>
          <p className="t-lead mt-6 max-w-xl">
            {text ??
              t("Message us on WhatsApp and someone on our team will read it. No bot, no ticket queue. Tell us what happened and we'll tell you what to do first.")}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <WhatsAppAction message={t("Hi MetaShield, I need urgent help with my account.")}>
              {t("Message us on WhatsApp")}
            </WhatsAppAction>
            <Action href="/contact" tone="ghost-light">
              {t("Send an email instead")}
            </Action>
          </div>
          <p className="mt-6 text-sm">{t("We will never ask for your password or login codes.")}</p>
        </div>
        <div className="reveal-tilt rounded-3xl border border-white/12 bg-white/6 p-3">
          <p className="px-4 pt-3 pb-4 text-sm">
            {t("Start with what happened. Each one opens WhatsApp to {phone}.", { phone: contact.phone.replace(/ /g, "\u00a0") })}
          </p>
          <ul className="space-y-2">
            {openers.map((opener) => (
              <li key={opener}>
                <a
                  href={whatsappLink(`${t("Hi MetaShield.")} ${t(opener)}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-2xl bg-white/8 px-5 py-4 font-medium text-white transition-colors hover:bg-signal-400 hover:text-on-brand"
                >
                  {t(opener)}
                  <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
