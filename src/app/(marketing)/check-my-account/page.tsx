import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { WizardPage } from "@/components/site/WizardPage";

const HealthCheckWizard = dynamic(
  () => import("@/components/HealthCheckWizard").then(m => m.HealthCheckWizard),
  {
    loading: () => (
      <div className="animate-pulse rounded-3xl border border-ink-100 bg-surface p-8">
        <div className="h-4 w-1/3 rounded bg-ink-100" />
        <div className="mt-4 h-3 w-2/3 rounded bg-ink-50" />
        <div className="mt-8 space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-11 rounded-xl bg-ink-50" />
          ))}
        </div>
        <div className="mt-8 h-11 w-full rounded-xl bg-brand-100" />
      </div>
    ),
  }
);

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Check My Account — Account Health Check"),
    description:
      t("Get a preliminary risk assessment for your Instagram, Facebook, Meta Business, TikTok or Google Ads account."),
  };
}

export default async function CheckMyAccountPage() {
  const t = await getT();
  return (
    <WizardPage
      t={t}
      title={t("Check My Account Health")}
      lead={t("Four short steps to a preliminary risk assessment, reviewed by our team. Takes about 3 minutes.")}
    >
      <HealthCheckWizard />
    </WizardPage>
  );
}
