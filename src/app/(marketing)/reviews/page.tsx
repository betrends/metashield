import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Recoveries } from "@/components/site/Recoveries";
import { Action, Band, PageHero } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Client Reviews"),
    description: t("Clients whose Instagram accounts we helped recover, with the notices and emails they received."),
  };
}

export default async function ReviewsPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={t("They were told it was permanent")}
        lead={t("Clients whose Instagram accounts we helped recover, with the notices and emails they received.")}
      />
      <Band className="!pt-4">
        <Recoveries t={t} eager />
        <div className="reveal mt-20 flex flex-wrap items-center justify-between gap-6 rounded-3xl ms-light bg-brand-200 p-6 sm:px-10">
          <p className="t-card font-display max-w-lg !text-2xl">Tell us what happened to yours. It takes about a minute</p>
          <Action href="/recovery-eligibility" className="!bg-ink-900 !text-white hover:!bg-ink-800" arrow>
            Start recovery
          </Action>
        </div>
      </Band>
      <EmergencyBand t={t} />
    </>
  );
}
