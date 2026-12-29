import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { PackagesGrid } from "@/components/PackagesGrid";
import { FOLLOWER_RANGES, formatNaira } from "@/lib/portal/case-fees";
import { Action, Band, Checks, Faq, Heading } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Pricing"),
    description:
      "MetaShield packages from ₦10,000/month (≈ $7) include account recovery at no extra cost. No package? Recovery is priced by follower count, after a free assessment.",
  };
}

const assessment = [
  "Full diagnosis of your account issue",
  "Recommended recovery path",
  "Clear timeline estimate",
  "Transparent quote before you commit",
];

const faq = [
  {
    q: "When do I pay?",
    a: "Only after your free assessment, when you've seen the quote and chosen to proceed. We never charge upfront without telling you what you're paying for.",
  },
  {
    q: "What if recovery isn't possible?",
    a: "You won't be charged the recovery fee. The assessment is free regardless of outcome.",
  },
  {
    q: "How is follower count verified?",
    a: "We review your account during the assessment. If your account is disabled we use the last known count from screenshots or platform data you provide.",
  },
  {
    q: "Are there payment plans?",
    a: "For larger cases, payment arrangements can be discussed during your assessment. Contact our team to ask.",
  },
  {
    q: "What payment methods do you accept?",
    a: "Bank transfer, and other methods discussed during onboarding. We'll confirm the options during your assessment.",
  },
  {
    q: "Is recovery really included in a package?",
    a: "Yes. If a registered account on your package is hacked or suspended, our team handles the recovery with no recovery fee. Accounts that are already disabled, or whose appeal was already rejected, aren't included. Recovery isn't guaranteed; Meta makes the final decision.",
  },
];

export default async function PricingPage() {
  const t = await getT();
  return (
    <>
      <section id="packages" className="sky-wash -mt-20 pt-20">
        <div className="container-page py-16 sm:py-20">
          <h1 className="t-page rise max-w-3xl">One subscription. Recovery included.</h1>
          <p className="t-lead rise mt-6 max-w-xl" style={{ "--d": 1 } as React.CSSProperties}>
            Choose by how many accounts you run. Already locked out without a package?{" "}
            <a href="#recovery" className="link">
              See one-off recovery fees
            </a>
          </p>
          <div className="mt-12">
            <PackagesGrid mode="public" />
          </div>
        </div>
      </section>

      <Band id="recovery">
        <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="self-start lg:sticky lg:top-28">
            <Heading title={t("Recovery starts with a free assessment")}>
              {t("Before any payment, we review your account status, the likely cause of the issue, and the best path to resolution. You get a clear diagnosis and a quote — completely free, no obligation.")}
            </Heading>
            <Checks items={assessment.map((i) => t(i))} className="mt-8" />
            <Action href="/recovery-eligibility" className="mt-9" arrow>
              Start recovery
            </Action>
          </div>
          <div className="reveal">
            <table className="w-full">
              <caption className="pb-5 text-left">
                <span className="t-card font-display">{"One-off recovery pricing"}</span>
                <span className="mt-1 block">
                  No package? The fee depends on your follower count. With a MetaShield package, eligible recoveries covered by your plan have no recovery fee.
                </span>
              </caption>
              <thead>
                <tr className="border-b-2 border-ink-900 text-ink-900">
                  <th scope="col" className="py-3 text-left font-semibold">{t("Followers")}</th>
                  <th scope="col" className="py-3 text-right font-semibold">{t("Recovery Fee")}</th>
                </tr>
              </thead>
              <tbody>
                {FOLLOWER_RANGES.map((tier) => (
                  <tr key={tier.value} className="border-b border-ink-100">
                    <td className="t-num py-3.5 text-lg">{tier.label.replace(" followers", "")}</td>
                    <td className="t-num py-3.5 text-right text-lg font-medium text-ink-900">{formatNaira(tier.feeKobo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-6">
              <strong className="font-semibold text-ink-900">{t("Business & agency accounts")}</strong>{" "}
              {t("(Meta Business Manager, ad accounts, multi-account cases) are assessed individually — prices may differ.")}{" "}
              <Link href="/contact" className="link">
                {t("Request a custom quote")}
              </Link>
            </p>
          </div>
        </div>
      </Band>

      <Band tone="tint">
        <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
          <Heading title={t("Common questions about pricing")} />
          <Faq items={faq.map((i) => ({ q: t(i.q), a: t(i.a) }))} />
        </div>
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
