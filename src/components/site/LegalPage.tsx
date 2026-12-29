import type { ReactNode } from "react";
import type { T } from "@/lib/i18n/translate";
import { brandName, contact } from "@/lib/site-config";
import { Band, PageHero } from "./ui";

const anchor = (heading: string) => `s${heading.split(".")[0]}`;

/** Privacy and terms: contents list beside a readable column. */
export function LegalPage({
  t,
  title,
  updated,
  intro,
  notice,
  sections,
}: {
  t: T;
  title: string;
  updated: string;
  intro: ReactNode;
  notice?: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <>
      <PageHero title={title} lead={intro}>
        <p className="mt-6 text-ink-400">{updated}</p>
      </PageHero>
      <Band className="!pt-4">
        <div className="grid gap-14 lg:grid-cols-[17rem_1fr]">
          <nav className="hidden self-start lg:sticky lg:top-28 lg:block" aria-label={title}>
            <ul className="space-y-2 text-[0.94rem]">
              {sections.map((s) => (
                <li key={s.heading}>
                  <a href={`#${anchor(s.heading)}`} className="hover:text-brand-700">
                    {t(s.heading)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-2xl space-y-12">
            {notice ? (
              <div className="rounded-2xl bg-signal-100 px-6 py-5 text-ink-800">
                <p className="font-semibold text-ink-900">{t("Important notice")}</p>
                <p className="mt-1.5 leading-relaxed">{notice}</p>
              </div>
            ) : null}
            {sections.map((s) => (
              <section key={s.heading} id={anchor(s.heading)}>
                <h2 className="t-card">{t(s.heading)}</h2>
                <div className="mt-4 space-y-4">
                  {s.body.split("\n\n").map((para) => (
                    <p key={para} className="leading-relaxed whitespace-pre-line">
                      {t(para, { brand: brandName, email: contact.email })}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </Band>
    </>
  );
}
