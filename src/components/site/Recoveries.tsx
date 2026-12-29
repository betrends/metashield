import Image from "next/image";
import type { T } from "@/lib/i18n/translate";
import { recoveries } from "@/lib/content/recoveries";
import { PlatformMark } from "./PlatformMark";

/** Real client recoveries with the platform's own screens as evidence. */
export function Recoveries({ t, eager = false }: { t: T; eager?: boolean }) {
  return (
    <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
      {recoveries.map((r) => (
        <figure key={r.handle} className="reveal-tilt flex flex-col">
          <div className="relative aspect-square overflow-clip rounded-3xl ms-dark bg-[#0c1c2f] shadow-(--shadow-lift)">
            <Image
              src={r.image}
              alt={t("Screenshot of the {name} recovery", { name: r.name })}
              fill
              loading={eager ? "eager" : "lazy"}
              sizes="(max-width: 768px) 92vw, 30vw"
              className="object-cover"
              style={{ objectPosition: r.focus, transform: `scale(${r.zoom})`, transformOrigin: r.focus }}
            />
          </div>
          <blockquote className="mt-6 flex-1 text-lg leading-relaxed text-ink-800">“{t(r.quote)}”</blockquote>
          <figcaption className="mt-5 flex items-center gap-3">
            <PlatformMark name="instagram" className="h-5 w-5 text-ink-400" />
            <span>
              <span className="font-semibold text-ink-900">{r.name}</span>{" "}
              <span className="text-ink-400">{r.handle}</span>
            </span>
          </figcaption>
          {r.youtubeId ? (
            <a
              href={`https://www.youtube.com/watch?v=${r.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link mt-3"
            >
              {t("Watch the video")}
            </a>
          ) : null}
        </figure>
      ))}
    </div>
  );
}
