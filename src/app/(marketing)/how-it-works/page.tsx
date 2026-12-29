import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { CaseCard } from "@/components/site/CaseCard";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon, type IconName } from "@/components/site/Icon";
import { Action, Band, Heading, PageHero, PointList } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("How It Works"),
    description:
      "MetaShield protects your Instagram, Facebook and ad accounts. If something goes wrong, we handle the recovery with you on WhatsApp.",
  };
}

const stages: { stage: string; description: string; icon: IconName }[] = [
  { stage: "New Lead", description: "You submit a case or complete the eligibility checker.", icon: "chat" },
  { stage: "Assessment Pending", description: "Our team reviews the details you've provided.", icon: "search" },
  { stage: "Payment Pending", description: "Once assessed, you'll receive a quote and next steps.", icon: "card" },
  { stage: "Documents Required", description: "We request any evidence or documentation needed.", icon: "file" },
  { stage: "Under Review", description: "Your case and documents are reviewed against platform requirements.", icon: "policy" },
  { stage: "Recovery Process", description: "We prepare and submit your appeal or recovery request.", icon: "shield" },
  { stage: "Awaiting Platform Response", description: "We monitor for a response and follow up where needed.", icon: "clock" },
  { stage: "Resolved / Unresolved", description: "You're notified of the outcome, with next steps either way.", icon: "check" },
];

const protection: { icon: IconName; title: string; text: string }[] = [
  { icon: "card", title: "Pick a package", text: "From ₦10,000/month (≈ $7). Account recovery is included." },
  { icon: "list", title: "Do your checklist", text: "We send you the must-do steps that secure your account." },
  { icon: "search", title: "Get regular checks", text: "We check your security and help you fix weak spots early." },
  { icon: "shield", title: "Recovery included", text: "Hacked or suspended? No extra cost on covered accounts. Accounts that are already disabled aren't included." },
];

const features: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "track",
    title: "Live case tracking",
    text: "See exactly which stage your case is at, without having to message us for an update.",
  },
  {
    icon: "chat",
    title: "Secure messaging",
    text: "Send and receive documents, screenshots and updates in one place — no scattered chats.",
  },
  {
    icon: "file",
    title: "Document center",
    text: "Upload evidence securely. We will never ask for your social media password.",
  },
];

export default async function HowItWorksPage() {
  const t = await getT();
  return (
    <>
      <PageHero
        title={"Protected first. Recovered if needed."}
        lead="We lower the risk before anything goes wrong. If it still does, we handle the recovery and you can follow every step."
        actions={
          <>
            <Action href="/pricing#packages" arrow>
              See the packages
            </Action>
            <Action href="/recovery-eligibility" tone="quiet">
              Start recovery
            </Action>
          </>
        }
        visual={<CaseCard t={t} />}
      />

      <Band>
        <Heading title="How protection works" className="mb-12" />
        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {protection.map((item, i) => (
            <li key={item.title} className="reveal border-t-2 border-brand-400 pt-6">
              <span className="flex items-center justify-between">
                <Icon name={item.icon} className="h-7 w-7 text-brand-600" />
                <span className="t-num text-ink-500">{i + 1}</span>
              </span>
              <h3 className="t-card mt-5">{item.title}</h3>
              <p className="mt-2 leading-relaxed">{item.text}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band tone="tint">
        <Heading title={"If you ever need a recovery"} className="mb-14">
          You send a short form, we save your case and carry on with you on WhatsApp. Every case moves through the same stages.
        </Heading>
        <ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((item, i) => (
            <li key={item.stage} className="reveal">
              <div className="flex items-center gap-4">
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                    i === stages.length - 1 ? "bg-brand-400 text-on-brand" : "bg-brand-100 text-ink-900"
                  }`}
                >
                  <Icon name={item.icon} className="h-6 w-6" />
                </span>
                <span className="h-px flex-1 bg-ink-200" />
                <span className="t-num text-ink-400">{i + 1}</span>
              </div>
              <h3 className="t-card mt-5">{t(item.stage)}</h3>
              <p className="mt-2 leading-relaxed">{t(item.description)}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-8">
          <Heading title={t("Log in instead of sending “any update?”")}>
            {t("Every recovery case gets a running timeline so you always know what's happened and what's next — no chasing required.")}
          </Heading>
          <Action href="/portal/login?mode=sign-up">{t("Create Your Portal Account")}</Action>
        </div>
        <PointList items={features.map((i) => ({ ...i, title: t(i.title), text: t(i.text) }))} />
      </Band>

      <EmergencyBand t={t} />
    </>
  );
}
