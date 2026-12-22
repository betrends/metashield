import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { Section, SectionHeading, Eyebrow } from "@/components/ui/Section";
import { Container } from "@/components/ui/Container";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Resources"),
    description:
      t("Guides on account security, platform policy and staying compliant to reduce the risk of restrictions."),
  };
}

// TODO before launch: replace with real published guides. Listed here as
// a content roadmap so the Resources hub has a clear structure from day one.
const resourceGroups = [
  {
    category: "Prevention",
    items: [
      {
        title: "5 account behaviors that commonly trigger restrictions",
        description:
          "What tends to draw platform attention, and how to avoid it.",
      },
      {
        title: "Setting up two-factor authentication the right way",
        description: "A practical walkthrough for personal and business accounts.",
      },
      {
        title: "A pre-launch checklist for new ad accounts",
        description: "Reduce early flags before you start spending.",
      },
    ],
  },
  {
    category: "Platform policy",
    items: [
      {
        title: "Understanding Meta's account integrity system",
        description: "A plain-language explainer of how enforcement generally works.",
      },
      {
        title: "Business Manager verification, explained",
        description: "What verification actually checks, and common failure points.",
      },
    ],
  },
  {
    category: "If something's already wrong",
    items: [
      {
        title: "What to do in the first hour after a disable notice",
        description: "The steps that matter most before you appeal.",
      },
      {
        title: "Preparing evidence for a stronger appeal",
        description: "What to gather, and how to present it clearly.",
      },
    ],
  },
];

// Meta's own policy pages (official links, opened in a new tab).
const metaPolicyGroups = [
  {
    category: "Rules for your content",
    items: [
      {
        title: "Community Standards",
        description: "What is and isn't allowed on Facebook, Instagram, Messenger and Threads.",
        href: "https://transparency.meta.com/policies/community-standards/",
      },
      {
        title: "Instagram Terms of Use",
        description: "The agreement you accept when you use Instagram.",
        href: "https://help.instagram.com/581066165581870",
      },
    ],
  },
  {
    category: "Ads and selling",
    items: [
      {
        title: "Advertising Standards",
        description: "What ads can and can't contain, and what can get an ad account restricted.",
        href: "https://transparency.meta.com/policies/ad-standards/",
      },
      {
        title: "Commerce, Pages and Branded Content policies",
        description: "Rules for selling, running Pages and groups, and paid partnerships.",
        href: "https://transparency.meta.com/policies/other-policies",
      },
      {
        title: "WhatsApp Business Messaging Policy",
        description: "What businesses can and can't do on WhatsApp.",
        href: "https://business.whatsapp.com/policy",
      },
    ],
  },
  {
    category: "When Meta takes action",
    items: [
      {
        title: "How Meta restricts accounts",
        description: "How strikes work and what restrictions they lead to.",
        href: "https://transparency.meta.com/enforcement/taking-action/restricting-accounts/",
      },
      {
        title: "How Meta disables accounts",
        description: "When accounts get disabled and how reviews work.",
        href: "https://transparency.meta.com/en-gb/enforcement/taking-action/disabling-accounts/",
      },
      {
        title: "Account Status on Instagram",
        description: "Check for removed posts and restrictions, and ask for a review.",
        href: "https://help.instagram.com/539126347315373",
      },
    ],
  },
];

function hostOf(href: string) {
  return new URL(href).hostname.replace(/^www\./, "");
}

export default async function ResourcesPage() {
  const t = await getT();
  return (
    <>
      <section className="bg-brand-glow">
        <Container className="py-16 sm:py-20">
          <div className="max-w-2xl">
            <Eyebrow>{t("Resources")}</Eyebrow>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl text-balance">{t("Practical guidance on account security & platform policy.")}</h1>
            <p className="mt-5 text-lg text-ink-600 text-balance">{t("Free guides to help you reduce risk on your own — and to give you context before you ever need a recovery case.")}</p>
          </div>
        </Container>
      </section>

      {/* Meta's official policies */}
      <Section id="meta-policies">
        <SectionHeading
          eyebrow={t("Official sources")}
          title={t("Meta's policies")}
          description={t("The rules Meta uses when it restricts or disables accounts, straight from Meta's own websites.")}
        />
        <div className="mt-10 space-y-10">
          {metaPolicyGroups.map((group) => (
            <div key={group.category}>
              <h3 className="text-sm font-semibold text-ink-900">{t(group.category)}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col rounded-2xl border border-ink-100 bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-base font-semibold text-ink-900 group-hover:text-brand-700">{t(item.title)}</span>
                      <svg viewBox="0 0 20 20" fill="none" className="mt-1 h-4 w-4 shrink-0 text-ink-400 group-hover:text-brand-600" aria-hidden="true">
                        <path d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3M11 4h5v5M16 4l-7 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span className="mt-2 flex-1 text-sm text-ink-500">{t(item.description)}</span>
                    <span className="mt-4 text-xs font-medium text-ink-400">{hostOf(item.href)}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 text-xs text-ink-400">
          {t("These links open Meta's own websites in a new tab. MetaShield is not affiliated with Meta, and Meta can change its policies at any time.")}
        </p>
      </Section>

      {resourceGroups.map((group, index) => (
        <Section key={group.category} className={index % 2 === 0 ? "bg-ink-50/50" : ""}>
          <SectionHeading title={t(group.category)} />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              <Card key={item.title} className="flex flex-col">
                <span className="inline-flex w-fit items-center rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-500">{t("Coming soon")}</span>
                <h3 className="mt-3 text-base font-semibold text-ink-900">
                  {t(item.title)}
                </h3>
                <p className="mt-2 text-sm text-ink-500">{t(item.description)}</p>
              </Card>
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}
