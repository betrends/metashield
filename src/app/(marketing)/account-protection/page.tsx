import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { HealthCard } from "@/components/site/HealthCard";
import { LayerStack } from "@/components/site/LayerStack";
import { NoExtraCostBanner } from "@/components/NoExtraCostBanner";
import { PackagesGrid } from "@/components/PackagesGrid";
import { Action, Band, Heading, PageHero } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Account Protection"),
    description:
      t("Account Health Checks, risk scoring and ongoing Protection Program monitoring — proactive risk reduction, not a guarantee of immunity."),
  };
}

const steps = [
  { step: "Select platform", detail: "Instagram, Facebook, Meta Business, TikTok, Google Ads or other." },
  { step: "Select account type", detail: "Personal, Creator, Business, Agency, E-commerce or Advertiser." },
  {
    step: "Describe the account",
    detail:
      "Account age, audience size, business category, advertising activity, previous restrictions or warnings.",
  },
  {
    step: "Upload evidence",
    detail:
      "Screenshots, warning messages, account status notices, or platform emails — reviewed by our team.",
  },
];

export default async function AccountProtectionPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"Fix the risk before the ban"}
        lead={"We find what makes your account look risky, fix it with you, and check it every month. No one can promise immunity; we lower the odds."}
        actions={
          <>
            <Action href="#subscriptions" arrow>
              See the packages
            </Action>
            <Action href="/check-my-account" tone="quiet">
              {t("Run a free account check")}
            </Action>
          </>
        }
        visual={<HealthCard t={t} />}
      />

      <Band>
        <Heading title={t("What we watch, layer by layer")}>
          Your package keeps watch every month, so problems are caught while they&apos;re still small.
        </Heading>
        <LayerStack t={t} />
      </Band>

      <Band id="subscriptions" tone="tint">
        <Heading title={"Pick by how many accounts you run"} className="mb-12">
          If a protected account is ever hacked or suspended, we recover it with no recovery fee on top. Accounts that are already disabled aren&apos;t included.
        </Heading>
        <PackagesGrid mode="public" />
      </Band>

      <NoExtraCostBanner packagesHref="#subscriptions" />

      <Band>
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="self-start lg:sticky lg:top-28">
            <Heading title={t("A short questionnaire, reviewed by a real person")}>
              {t("Enter your account details and receive an assessment of potential risks — reviewed by our team, not an automated guess.")}
            </Heading>
            <Action href="/check-my-account" className="mt-8" arrow>
              {t("Start Your Free Health Check")}
            </Action>
          </div>
          <ol>
            {steps.map((item, i) => (
              <li key={item.step} className="reveal grid grid-cols-[3.5rem_1fr] border-t border-ink-200 py-8">
                <span className="t-num text-3xl font-medium leading-none text-brand-500">{i + 1}</span>
                <span>
                  <span className="t-card font-display block">{t(item.step)}</span>
                  <span className="mt-2 block">{t(item.detail)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
