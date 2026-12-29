import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { RecoveryRequestForm } from "@/components/RecoveryRequestForm";
import { WizardPage } from "@/components/site/WizardPage";

export const metadata: Metadata = {
  title: "Start account recovery",
  description: "Tell us which account you lost and what happened. We save your case and open WhatsApp so you can talk to the person handling it.",
  alternates: { canonical: "/recovery-eligibility" },
};

export default async function StartRecoveryPage() {
  const t = await getT();
  return (
    <WizardPage
      t={t}
      title="Start your recovery"
      lead="It takes about a minute. We save your case, then open WhatsApp with your details typed in, so you can talk to the person handling it."
    >
      <RecoveryRequestForm />
    </WizardPage>
  );
}
