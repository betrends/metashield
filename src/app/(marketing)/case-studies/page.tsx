import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { caseStudies } from "@/lib/content/case-studies";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon } from "@/components/site/Icon";
import { Band, PageHero } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Case Studies"),
    description: t("Example recovery cases across Instagram, Facebook and Meta Business, from first notice to outcome."),
  };
}

// The entries in lib/content/case-studies.ts are illustrative, so this page
// says so. Reword it once they are replaced with real, documented cases.
export default async function CaseStudiesPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={t("How a case typically plays out")}
        lead={
          <>
            {t("These are example cases that show the kind of work we handle and how long it can take. For named clients and their evidence, see")}{" "}
            <Link href="/reviews" className="link">
              {t("client recoveries")}
            </Link>
            .
          </>
        }
      />
      <Band className="!pt-4">
        <ul>
          {caseStudies.map((study) => (
            <li key={study.id} className="reveal grid gap-x-12 gap-y-6 border-t border-ink-200 py-10 lg:grid-cols-[1.1fr_1.4fr_10rem]">
              <div>
                <p className="text-ink-400">
                  {t(study.platform)} · {t(study.accountType)}
                </p>
                <h2 className="t-card mt-2 !text-2xl">{t(study.problem)}</h2>
              </div>
              <div>
                <p className="text-ink-400">{t("Issue")}</p>
                <p className="mt-1 text-lg text-ink-900">{t(study.issue)}</p>
                <p className="mt-5 flex flex-wrap items-center gap-3 font-medium">
                  <span className="rounded-full bg-signal-100 px-3.5 py-1.5 text-signal-700">{t(study.initialStatus)}</span>
                  <Icon name="arrow" className="h-4 w-4 text-ink-400" />
                  <span className="rounded-full bg-brand-200 px-3.5 py-1.5 text-ink-900">{t(study.resolution)}</span>
                </p>
              </div>
              <p className="lg:text-right">
                <span className="t-num block text-4xl font-medium text-ink-900">{t(study.timeline)}</span>
                <span className="text-ink-400">{t("Timeline")}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="border-t border-ink-200 pt-6">
          {t("Timelines and outcomes vary by case complexity. Past results don't guarantee future outcomes.")}
        </p>
      </Band>
      <EmergencyBand t={t} />
    </>
  );
}
