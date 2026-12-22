import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { guideBySlug, guides, type GuideBlock } from "@/lib/content/guides";
import { recoveryWhatsappUrl } from "@/lib/site-config";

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
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-200">
                {i + 1}
              </span>
              <span className="pt-0.5">{item}</span>
            </li>
          ))}
        </ol>
      );
    case "note":
      return (
        <p className="mt-6 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4 text-[15px] leading-7 text-brand-900">{block.text}</p>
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
      <Container>
        <div className="mx-auto max-w-[44rem]">
          <Link href="/resources" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            ← All guides
          </Link>
          <p className="mt-8 text-sm font-medium text-brand-700">
            {guide.category} · {guide.minutes} min read
          </p>
          <h1 className="mt-3 text-balance text-3xl font-semibold leading-tight tracking-tight text-ink-900 sm:text-[2.6rem]">{guide.title}</h1>
          <p className="mt-5 text-lg leading-8 text-ink-600">{guide.intro}</p>

          <div className="mt-10 border-t border-ink-100">
            {guide.sections.map((section) => (
              <section key={section.heading} className="mt-10">
                <h2 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">{section.heading}</h2>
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
                      {s.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-400">Meta can change its menus and policies at any time. MetaShield is not affiliated with Meta.</p>
            </div>
          ) : null}

          <div className="ms-dark mt-12 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-8 text-center text-white sm:px-10">
            <h2 className="text-2xl font-semibold tracking-tight">Need help with your account?</h2>
            <p className="mx-auto mt-2 max-w-md text-brand-100">
              Our team recovers hacked and suspended accounts, and protects them every month with a MetaShield package.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href="/pricing#packages" size="lg" className="!bg-surface !text-brand-700 hover:!bg-brand-50">
                See the packages
              </ButtonLink>
              <ButtonLink href={recoveryWhatsappUrl()} target="_blank" size="lg" variant="outline" className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10">
                Start recovery on WhatsApp
              </ButtonLink>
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
      </Container>
    </article>
  );
}
