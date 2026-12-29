import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { recoveryPlatforms } from "@/lib/content/recovery";
import { plans, usdOf } from "@/lib/portal/billing";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon, type IconName } from "@/components/site/Icon";
import { PlatformTile } from "@/components/site/PlatformMark";
import { Action, Band, Checks, Heading, PageHero, PointList } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Business & Ad Account Issues"),
    description:
      t("Support for Meta Business Manager restrictions, Business Portfolio issues and advertising account problems affecting businesses and agencies."),
  };
}

const metaBusiness = recoveryPlatforms.find((p) => p.slug === "meta-business")!;
const businessPlan = plans.find((p) => p.id === "biz")!;

const forTeams: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "file",
    title: "Multiple accounts",
    text: "Manage recovery and protection across every ad account and Page tied to your Business Manager.",
  },
  {
    icon: "users",
    title: "Multiple admins",
    text: "We review admin roles and access as part of every Business Manager assessment.",
  },
  {
    icon: "search",
    title: "Business Manager review",
    text: "A structured audit of your Business Manager health, not just a single flagged asset.",
  },
  {
    icon: "ads",
    title: "Ad account monitoring",
    text: "Ongoing visibility into spend limits, disapprovals and policy flags before they escalate.",
  },
  {
    icon: "clock",
    title: "Priority case handling",
    text: "Business and agency cases are fast-tracked given the operational impact of downtime.",
  },
  {
    icon: "user",
    title: "Dedicated account manager",
    text: "A single point of contact who knows your account history — available with a package.",
  },
];

const assets = ["Campaigns paused", "Pages disconnected", "Team access cut off", "Revenue lost"];

export default async function BusinessAdsPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"One restriction can stop everything"}
        lead={"A restricted Business Manager takes every campaign, Page and team member down with it. We protect them together, and handle the case if it happens."}
        actions={
          <>
            <Action href="#business-plan" arrow>
              {t("See the Business plan")}
            </Action>
            <Action href="/recovery-eligibility" tone="quiet">
              Start recovery
            </Action>
          </>
        }
        visual={
          <div className="panel p-7 sm:p-8">
            <div className="flex items-center gap-4">
              <PlatformTile name="meta" />
              <div>
                <p className="t-card">{t("Business Manager")}</p>
                <p className="font-medium text-signal-600">{t("Restricted")}</p>
              </div>
            </div>
            <ul className="mt-4 ml-7 border-l-2 border-signal-300">
              {assets.map((label) => (
                <li key={label} className="relative py-2.5 pl-8">
                  <span className="absolute top-1/2 left-0 h-0.5 w-6 bg-signal-300" />
                  <span className="flex items-center justify-between rounded-2xl bg-signal-100 px-5 py-3.5 font-medium text-ink-900">
                    {t(label)}
                    <Icon name="lock" className="h-5 w-5 text-signal-600" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <Band>
        <Heading title={t("Meta Business Manager & advertising issues we resolve")} className="mb-12" />
        <ul>
          {metaBusiness.issues.map((issue) => (
            <li key={issue.slug} className="reveal grid gap-x-10 gap-y-3 border-t border-ink-200 py-8 md:grid-cols-[1fr_1.5fr_12rem]">
              <h3 className="t-card">{t(issue.problem)}</h3>
              <p className="leading-relaxed">{t(issue.diagnosis)}</p>
              <p className="flex items-center gap-2 text-ink-900 md:justify-end md:self-start">
                <Icon name="clock" className="h-4 w-4 text-brand-600" />
                {t(issue.timeline)}
              </p>
            </li>
          ))}
        </ul>
        <Action href="/account-recovery#meta-business" tone="quiet" className="mt-6">
          {t("See the full recovery process")}
        </Action>
      </Band>

      <Band tone="tint">
        <Heading title={t("Structured for businesses and agencies managing multiple accounts")} className="mb-12" />
        <PointList items={forTeams.map((i) => ({ ...i, title: t(i.title), text: t(i.text) }))} />
      </Band>

      <Band id="business-plan">
        <div className="reveal grid gap-12 rounded-[2rem] ms-light bg-brand-200 p-6 text-ink-700 sm:p-14 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="t-section">{"MetaShield Business"}</h2>
            <p className="t-lead mt-4">{businessPlan.description}</p>
            <p className="mt-8 flex flex-wrap items-baseline gap-2">
              <span className="t-num text-5xl font-medium text-ink-900">{t(businessPlan.price)}</span>
              /month (≈ {usdOf(businessPlan.priceKobo)})
            </p>
            <Action href="/pricing#packages" className="mt-8 !bg-ink-900 !text-white hover:!bg-ink-800">
              Get this package
            </Action>
          </div>
          <Checks items={businessPlan.features.map((f) => t(f))} className="text-lg" />
        </div>
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
