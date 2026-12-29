import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { guides } from "@/lib/content/guides";
import type { Metadata } from "next";
import { EmergencyBand } from "@/components/site/EmergencyBand";
import { Icon } from "@/components/site/Icon";
import { Band, Heading, PageHero } from "@/components/site/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Resources"),
    description:
      t("Guides on account security, platform policy and staying compliant to reduce the risk of restrictions."),
  };
}

// The guides, grouped as on the page (content in lib/content/guides.ts).
const resourceGroups = (["Prevention", "Platform policy", "If something's already wrong"] as const).map((category) => ({
  category,
  items: guides.filter((g) => g.category === category),
}));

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

export default async function ResourcesPage() {
  const t = await getT();
  return (
    <>
      <PageHero title="Protect it yourself" lead="Free guides on account security and platform rules. Useful before you ever need us." />

      <Band className="!pt-4">
        <div className="space-y-16">
          {resourceGroups.map((group) => (
            <div key={group.category} className="grid gap-x-14 gap-y-6 lg:grid-cols-[0.5fr_1.5fr]">
              <h2 className="t-section reveal !text-3xl lg:sticky lg:top-28 lg:self-start">{t(group.category)}</h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.slug} className="reveal border-t border-ink-200">
                    <Link href={`/resources/${item.slug}`} className="group flex items-start justify-between gap-6 py-6">
                      <span>
                        <span className="t-card font-display block group-hover:text-brand-700">{t(item.title)}</span>
                        <span className="mt-1.5 block max-w-xl">{t(item.description)}</span>
                        <span className="mt-2 block text-sm text-ink-500">{item.minutes} min read</span>
                      </span>
                      <Icon name="arrow" className="mt-1 h-5 w-5 text-brand-600 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Band>

      <Band id="meta-policies" tone="tint">
        <Heading title="Meta's own rules" className="mb-12">
          What Meta checks against when it restricts or disables an account, on Meta&apos;s own websites.
        </Heading>
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-3">
          {metaPolicyGroups.map((group) => (
            <div key={group.category}>
              <h3 className="t-card">{t(group.category)}</h3>
              <ul className="mt-4">
                {group.items.map((item) => (
                  <li key={item.href} className="border-t border-ink-200">
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className="group block py-4">
                      <span className="flex items-start justify-between gap-3 font-semibold text-ink-900 group-hover:text-brand-700">
                        {t(item.title)}
                        <Icon name="external" className="mt-1 h-4 w-4 text-brand-600" />
                      </span>
                      <span className="mt-1 block text-[0.95rem]">{t(item.description)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-ink-500">MetaShield is not affiliated with Meta, and Meta can change its policies at any time.</p>
      </Band>
      <EmergencyBand t={t} />
    </>
  );
}
