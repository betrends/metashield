import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { contact } from "@/lib/site-config";
import { ContactForm } from "@/components/ContactForm";
import { Band, PageHero, WhatsAppAction } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Contact"),
    description: t("Get in touch about an account recovery, protection or business case."),
  };
}

export default async function ContactPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"Talk to a real person"}
        lead={
          <>
            Lost an account?{" "}
            <Link href="/recovery-eligibility" prefetch={false} className="link">
              Start a recovery case
            </Link>{" "}
            for the fastest answer. For anything else, message us here.
          </>
        }
      />
      <Band className="!pt-4">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <div className="rounded-3xl bg-signal-100 p-6 sm:p-8">
              <h2 className="t-card !text-2xl">{t("Is it an emergency?")}</h2>
              <p className="mt-3 leading-relaxed text-ink-700">
                {t("If your account was just hacked, disabled or restricted, message us on WhatsApp. You'll be talking to a real person.")}
              </p>
              <WhatsAppAction message={t("Hi MetaShield, I need urgent help with my account.")} className="mt-6">
                {t("Message us on WhatsApp")}
              </WhatsAppAction>
            </div>
            <dl className="mt-10 space-y-5">
              {[
                { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
                { label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
                { label: "Location", value: t(contact.address) },
              ].map((method) => (
                <div key={method.label}>
                  <dt className="text-ink-400">{t(method.label)}</dt>
                  <dd className="mt-0.5 text-lg font-medium text-ink-900">
                    {method.href ? <a href={method.href} className="hover:text-brand-700">{method.value}</a> : method.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 max-w-md">
              {t("We typically respond within 24 hours. For urgent business or ad account issues, mention it in your message and we'll prioritize accordingly.")}
            </p>
          </div>
          <div className="self-start">
            <ContactForm />
          </div>
        </div>
      </Band>
    </>
  );
}
