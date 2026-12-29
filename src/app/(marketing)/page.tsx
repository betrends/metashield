import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { recoveryPlatforms } from "@/lib/content/recovery";
import { RECOVERY_PATH, securityAuditWhatsappUrl } from "@/lib/site-config";
import { PackagesGrid } from "@/components/PackagesGrid";
import { NoExtraCostBanner } from "@/components/NoExtraCostBanner";
import { ProtectedCount } from "@/components/ProtectedCount";
import { BotSweep } from "@/components/site/BotSweep";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon, type IconName } from "@/components/site/Icon";
import { LayerStack } from "@/components/site/LayerStack";
import { PlatformMark, PlatformTile, type Platform } from "@/components/site/PlatformMark";
import { Recoveries } from "@/components/site/Recoveries";
import { Shield3D } from "@/components/site/Shield3D";
import { Action, Band, Heading, PointList } from "@/components/site/ui";

const orbit: Platform[] = ["instagram", "facebook", "tiktok", "messenger", "threads"];

const platformMark: Record<string, Platform> = {
  instagram: "instagram",
  facebook: "facebook",
  "meta-business": "meta",
};

const trust: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "lock",
    title: "We never ask for your password",
    text: "Recovery and verification go through official platform channels only. Anyone asking for your password isn't us.",
  },
  {
    icon: "file",
    title: "Your documents stay private",
    text: "Only the staff working on your case can open what you send, and we keep it no longer than we need it.",
  },
  {
    icon: "track",
    title: "You can see every step",
    text: "Each case moves through clear stages in your dashboard, so you never have to ask what's happening.",
  },
];

const auditSteps = ["Who can sign in", "Recovery email and phone", "Connected apps and admins", "Warnings and flagged posts"];

export default async function Home() {
  const t = await getT();
  return (
    <>
      <section className="sky-wash -mt-20 overflow-clip pt-20">
        <div className="container-page grid items-center gap-4 pt-10 pb-12 sm:pt-14 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.05fr_1fr] lg:py-8">
          <div>
            <h1 className="t-hero rise">Keep your accounts yours.</h1>
            <p className="t-lead rise mt-6 max-w-lg" style={{ "--d": 1 } as React.CSSProperties}>
              Monthly protection for Instagram, Facebook and Meta ads. If you&apos;re ever hacked or suspended, we handle the recovery.
            </p>
            <div className="rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ "--d": 2 } as React.CSSProperties}>
              <Action href="#packages" arrow>
                Protect my accounts
              </Action>
              <Action href={RECOVERY_PATH} tone="quiet">
                I&apos;m locked out
              </Action>
            </div>
            <ProtectedCount />
          </div>
          <Shield3D logos={orbit.map((name) => <PlatformTile key={name} name={name} />)} />
        </div>
      </section>

      <Band>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Heading title="Platforms are clearing out bots. Real accounts go down with them.">
            Automated checks look for patterns: a new login, a burst of activity, a few reports in a row. Real people match those patterns too. We find
            what makes your account look risky and fix it first.
          </Heading>
          <BotSweep t={t} />
        </div>
      </Band>

      <NoExtraCostBanner packagesHref="#packages" />

      <Band>
        <Heading title="Disabled, then back online" className="mb-12 sm:mb-14">
          Three clients, with the notices and emails Instagram sent them.
        </Heading>
        <Recoveries t={t} />
        <p className="mt-12">
          <Link href="/reviews" className="link">
            See all reviews
          </Link>
        </p>
      </Band>

      <Band tone="tint">
        <Heading title="Four layers between your account and a takedown">
          No service can make an account immune. We close the gaps that lead to most bans, and move quickly if one still happens.
        </Heading>
        <LayerStack t={t} />
      </Band>

      <Band id="packages">
        <Heading title="One subscription, recovery included" className="mb-10">
          Choose by how many accounts you run. Cancel any time before your next billing date.
        </Heading>
        <PackagesGrid mode="public" />
      </Band>

      <Band id="security-audit" tone="tint">
        <div className="panel grid gap-10 p-6 sm:p-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="t-section">Book a security audit</h2>
            <p className="t-lead mt-5">
              We go through your Instagram, Facebook and Meta Business accounts with you on WhatsApp, find the gaps hackers and bans get through, and help
              you close them.
            </p>
            <Action href={securityAuditWhatsappUrl} className="mt-8">
              <PlatformMark name="whatsapp" className="h-5 w-5" />
              Book on WhatsApp
            </Action>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {auditSteps.map((step) => (
              <li key={step} className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-4 font-medium text-ink-900">
                <Icon name="search" className="h-5 w-5 text-brand-600" />
                {step}
              </li>
            ))}
          </ul>
        </div>
      </Band>

      <Band>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="self-start lg:sticky lg:top-28">
            <Heading title="Already locked out?">
              Tell us which account and what happened. We save your case, then open WhatsApp so you can talk to the person handling it.
            </Heading>
            <Action href={RECOVERY_PATH} className="mt-8" arrow>
              Start recovery
            </Action>
          </div>
          <ul>
            {recoveryPlatforms.map((platform) => (
              <li key={platform.slug} className="reveal border-t border-ink-200">
                <Link href={`/account-recovery#${platform.slug}`} className="group grid gap-5 py-8 sm:grid-cols-[auto_1fr_auto]">
                  <PlatformTile name={platformMark[platform.slug]} />
                  <span>
                    <span className="t-card block !text-2xl">{platform.platform}</span>
                    <span className="mt-2 block max-w-lg">{platform.summary}</span>
                    <span className="mt-4 flex flex-wrap gap-2">
                      {platform.issues.slice(0, 4).map((issue) => (
                        <span key={issue.slug} className="rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-800">
                          {issue.problem}
                        </span>
                      ))}
                    </span>
                  </span>
                  <Icon name="arrow" className="hidden h-6 w-6 self-center text-brand-600 transition-transform group-hover:translate-x-1.5 sm:block" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Band>

      <Band className="!pt-0">
        <Heading title="Handled with care" className="mb-12" />
        <PointList items={trust} />
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
