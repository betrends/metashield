import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { recoveryPlatforms } from "@/lib/content/recovery";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon } from "@/components/site/Icon";
import { PlatformMark, PlatformTile, type Platform } from "@/components/site/PlatformMark";
import { Action, Band, Checks, PageHero } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Account Recovery"),
    description:
      t("Professional recovery support for disabled, suspended, restricted or hacked Instagram, Facebook and Meta Business accounts."),
  };
}

const marks: Record<string, Platform> = {
  instagram: "instagram",
  facebook: "facebook",
  "meta-business": "meta",
};

const path = [
  { label: "Diagnosis", text: "We work out why it happened and whether we can help." },
  { label: "Quote", text: "You see the price and timeline before paying anything." },
  { label: "Appeal", text: "We prepare the evidence and submit through official channels." },
  { label: "Resolution", text: "We follow up until there's an answer, and tell you either way." },
];

export default async function AccountRecoveryPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"Get your account back"}
        lead={"Hacked, suspended or locked out? Tell us what happened. We save your case and you talk to a real person on WhatsApp."}
        actions={
          <>
            <Action href="/recovery-eligibility" arrow>
              Start recovery
            </Action>
            <Action href="/pricing#recovery" tone="quiet">
              {t("Recovery fees")}
            </Action>
          </>
        }
        visual={
          <ol className="panel p-7 sm:p-8">
            {path.map((item, i) => (
              <li key={item.label} className="relative flex gap-5 pb-7 last:pb-0">
                {i < path.length - 1 ? <span className="absolute top-11 bottom-1 left-[21px] w-0.5 bg-brand-200" /> : null}
                <span
                  className={`t-num grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg font-medium ${
                    i === path.length - 1 ? "bg-brand-400 text-on-brand" : "bg-brand-100 text-ink-900"
                  }`}
                >
                  {i === path.length - 1 ? <Icon name="check" /> : i + 1}
                </span>
                <span>
                  <span className="t-card font-display block">{t(item.label)}</span>
                  <span className="mt-1 block">{t(item.text)}</span>
                </span>
              </li>
            ))}
          </ol>
        }
      >
        <nav className="rise mt-10 flex flex-wrap gap-2" style={{ "--d": 3 } as React.CSSProperties}>
          {recoveryPlatforms.map((platform) => (
            <a
              key={platform.slug}
              href={`#${platform.slug}`}
              className="flex items-center gap-2 rounded-full bg-surface/80 px-4 py-2.5 font-medium text-ink-800 ring-1 ring-ink-200 transition-shadow hover:ring-2 hover:ring-brand-400"
            >
              <PlatformMark name={marks[platform.slug]} className="h-4 w-4" />
              {t(platform.platform)}
            </a>
          ))}
        </nav>
      </PageHero>

      {recoveryPlatforms.map((platform, index) => (
        <Band key={platform.slug} id={platform.slug} tone={index % 2 ? "tint" : "plain"}>
          <div className="grid gap-12 lg:grid-cols-[0.6fr_1.4fr]">
            <div className="reveal self-start lg:sticky lg:top-28">
              <PlatformTile name={marks[platform.slug]} />
              <h2 className="t-section mt-6">{t("{platform} Recovery", { platform: t(platform.platform) })}</h2>
              <p className="t-lead mt-4">{t(platform.summary)}</p>
            </div>
            <div className="divide-y divide-ink-200 border-y border-ink-200">
              {platform.issues.map((issue) => (
                <details key={issue.slug} className="faq">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6">
                    <span>
                      <span className="t-card font-display block">{t(issue.problem)}</span>
                      <span className="mt-1 block text-ink-400">{t(issue.timeline)}</span>
                    </span>
                    <Icon name="plus" className="plus h-6 w-6 text-brand-600" />
                  </summary>
                  <div className="grid gap-x-12 gap-y-8 pt-2 pb-10 md:grid-cols-[1.3fr_1fr]">
                    <div>
                      <p className="leading-relaxed">{t(issue.diagnosis)}</p>
                      <h3 className="mt-7 font-medium text-ink-900">{t("Our Process")}</h3>
                      <ol className="mt-3 list-decimal space-y-2.5 pl-5 marker:font-semibold marker:text-brand-600">
                        {issue.process.map((step) => (
                          <li key={step} className="pl-1.5">{t(step)}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <h3 className="font-medium text-ink-900">{t("What You'll Need")}</h3>
                      <Checks items={issue.requirements.map((r) => t(r))} className="mt-3" />
                      <Action href="/recovery-eligibility" size="sm" className="mt-7">
                        {t("Start this recovery")}
                      </Action>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </Band>
      ))}

      <EmergencyBand
        t={t}
        title={t("Don't see your exact issue?")}
        text={t("We handle a wide range of account issues across Instagram, Facebook and Meta Business. Reach out and we'll assess your specific case — free initial review.")}
      />
    </>
  );
}
