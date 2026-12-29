import type { ReactNode } from "react";
import type { T } from "@/lib/i18n/translate";
import { Icon } from "./Icon";
import { WhatsAppAction } from "./ui";

/** Shell for the two questionnaires: the form first, reassurance beside it. */
export function WizardPage({ t, title, lead, children }: { t: T; title: string; lead: string; children: ReactNode }) {
  return (
    <section className="sky-wash -mt-20 pt-20">
      <div className="container-page grid gap-12 py-14 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="self-start lg:sticky lg:top-28">
          <h1 className="t-section">{title}</h1>
          <p className="t-lead mt-5 max-w-md">{lead}</p>
          <p className="mt-7 flex max-w-md items-start gap-3">
            <Icon name="lock" className="mt-0.5 h-5 w-5 text-brand-600" />
            {t("We will never ask for your password or login codes.")}
          </p>
          <div className="mt-9 hidden border-t border-ink-200 pt-7 lg:block">
            <p className="mb-4 font-medium text-ink-900">{t("Can't wait? Talk to a real person.")}</p>
            <WhatsAppAction size="sm" message={t("Hi MetaShield, I need urgent help with my account.")}>
              {t("Message us on WhatsApp")}
            </WhatsAppAction>
          </div>
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}
