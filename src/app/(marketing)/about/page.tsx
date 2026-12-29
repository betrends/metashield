import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { brandName } from "@/lib/site-config";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon, type IconName } from "@/components/site/Icon";
import { Action, Band, Heading, PageHero, PointList } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("About"),
    description: t("About {brand} — an independent account-support service helping people and businesses recover, protect and manage their digital accounts.", { brand: brandName }),
  };
}

const story = [
  {
    title: "The problem we saw",
    body: "An account gets restricted, and the person behind it has no clear process, no timeline, and no one to explain why. Hours become days. Days become weeks.",
  },
  {
    title: "What we built instead",
    body: "A structured, documented alternative — with a real case file, a named agent, stage-by-stage updates, and a portal you can log into at any time.",
  },
  {
    title: "Who we serve",
    body: "Creators, small businesses, e-commerce sellers, ad agencies, and anyone whose livelihood depends on a digital account staying active.",
  },
];

const pillars: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "shield",
    title: "Protect",
    text: "Health assessments and proactive risk reduction before problems start. Know your risk score before the platform acts.",
  },
  {
    icon: "key",
    title: "Recover",
    text: "Account recovery and restriction resolution when something has already gone wrong — disabled profiles, suspended pages, hacked access.",
  },
  {
    icon: "track",
    title: "Manage",
    text: "Ongoing monitoring, monthly reviews and priority support for businesses and creators who can't afford downtime.",
  },
];

const commitments: { icon: IconName; text: string }[] = [
  { icon: "lock", text: "We will never ask for your social media password" },
  { icon: "file", text: "Secure, access-limited document handling" },
  { icon: "user", text: "Client confidentiality on every case" },
  { icon: "trash", text: "A clear data-deletion policy" },
  { icon: "policy", text: "Published privacy policy and terms of service" },
  { icon: "card", text: "Transparent pricing — no hidden fees" },
];

export default async function AboutPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"Your account is your livelihood"}
        lead={
          <>
            {brandName}{" "}
            {t("is an independent account-support service based in Nigeria, helping individuals and businesses recover, protect and manage their digital accounts across Instagram, Facebook, Meta Business, TikTok and more.")}
          </>
        }
        actions={
          <>
            <Action href="/how-it-works" arrow>
              {t("How It Works")}
            </Action>
            <Action href="/contact" tone="quiet">
              {t("Talk to Our Team")}
            </Action>
          </>
        }
        visual={
          <div className="panel p-7 sm:p-8">
            <p className="t-card">{t("What we commit to on every single case")}</p>
            <ul className="mt-5 divide-y divide-ink-100">
              {commitments.map((item) => (
                <li key={item.text} className="flex items-center gap-4 py-3.5">
                  <Icon name={item.icon} className="h-5 w-5 text-brand-600" />
                  <span className="text-ink-800">{t(item.text)}</span>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <Band>
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
          <Heading title={t("Built to fix a broken process")} className="self-start lg:sticky lg:top-28">
            {t("The same story kept repeating: account restricted, no explanation, no path forward. We built the structured alternative.")}
          </Heading>
          <div>
            {story.map((item) => (
              <div key={item.title} className="reveal border-t border-ink-200 py-9">
                <h3 className="t-card !text-2xl">{t(item.title)}</h3>
                <p className="t-lead mt-3">{t(item.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </Band>

      <Band tone="tint">
        <Heading title={t("Three services, one goal: fewer surprises")} className="mb-12" />
        <PointList items={pillars.map((i) => ({ ...i, title: t(i.title), text: t(i.text) }))} />
      </Band>

      <Band>
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-2">
          <Heading title={t("Honest about what we can and can't do")} />
          <div className="reveal t-lead space-y-5">
            <p>{t("No service can guarantee an account is immune from platform enforcement. When we say \"protection,\" we mean proactive risk reduction.")}</p>
            <p>
              {brandName}{" "}
              {t("identifies the things that commonly trigger restrictions and helps you address them — before they escalate or after they've already happened.")}
            </p>
          </div>
        </div>
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
