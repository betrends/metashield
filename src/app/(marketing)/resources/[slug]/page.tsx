import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Action } from "@/components/site/ui";
import { Icon } from "@/components/site/Icon";
import { guideBySlug, guides, type GuideBlock } from "@/lib/content/guides";
import { RECOVERY_PATH } from "@/lib/site-config";

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = guideBySlug(slug);
  if (!guide) return {};
  return { title: guide.title, description: guide.description };
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.kind) {
    case "p":
      return <p className="mt-4 text-[17px] leading-8 text-ink-700">{block.text}</p>;
    case "list":
      return (
        <ul className="mt-4 space-y-3">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3 text-[17px] leading-7 text-ink-700">
              <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="mt-5 space-y-3">
          {block.items.map((item, i) => (
            <li key={item} className="flex gap-4 text-[17px] leading-7 text-ink-700">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ">
                {i + 1}
              </span>
              <span className="pt-0.5">{item}</span>
            </li>
          ))}
        </ol>
      );
    case "note":
      return (
        <p className="mt-6 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4 text-[15px] leading-7 text-ink-800">{block.text}</p>
      );
  }
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = guideBySlug(slug);
  if (!guide) notFound();
  const more = guides.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return (
    <article className="py-14 sm:py-20">
      <div className="container-page">
        <div className="mx-auto max-w-[44rem]">
          <Link href="/resources" className="inline-flex items-center gap-2 font-semibold text-brand-700">
            <Icon name="back" className="h-4 w-4" />
            All guides
          </Link>
          <p className="mt-8 text-sm font-medium text-brand-700">
            {guide.category} · {guide.minutes} min read
          </p>
          <h1 className="t-page mt-3 !text-[clamp(2rem,1.4rem+2.6vw,3.25rem)]">{guide.title}</h1>
          <p className="t-lead mt-5">{guide.intro}</p>

          <div className="mt-10 border-t border-ink-100">
            {guide.sections.map((section) => (
              <section key={section.heading} className="mt-10">
                <h2 className="t-card !text-2xl">{section.heading}</h2>
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </section>
            ))}
          </div>

          {guide.sources?.length ? (
            <div className="mt-12 rounded-2xl bg-ink-50 px-5 py-4">
              <p className="text-sm font-semibold text-ink-900">From Meta</p>
              <ul className="mt-2 space-y-1.5">
                {guide.sources.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-700 underline-offset-2 hover:underline">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-400">Meta can change its menus and policies at any time. MetaShield is not affiliated with Meta.</p>
            </div>
          ) : null}

          <div className="deep ms-dark mt-14 rounded-3xl px-6 py-9 sm:px-10">
            <h2 className="t-section !text-3xl">Need help with your account?</h2>
            <p className="mt-3 max-w-md">We recover hacked and suspended accounts, and protect them every month with a package.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Action href="/pricing#packages">See the packages</Action>
              <Action href={RECOVERY_PATH} tone="ghost-light">
                Start recovery
              </Action>
            </div>
          </div>

          <div className="mt-14">
            <p className="text-sm font-semibold text-ink-900">More guides</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {more.map((g) => (
                <Link key={g.slug} href={`/resources/${g.slug}`} className="group rounded-2xl border border-ink-100 bg-surface p-4 transition-colors hover:border-brand-300">
                  <p className="text-xs text-ink-400">{g.minutes} min read</p>
                  <p className="mt-1 text-sm font-semibold leading-snug text-ink-900 group-hover:text-brand-700">{g.title}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
