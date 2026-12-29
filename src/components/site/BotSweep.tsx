import type { T } from "@/lib/i18n/translate";
import { Icon } from "./Icon";

// b = bot, c = real account caught in the sweep, s = protected account
const map = ["bbcbbsb", "bsbbbbc", "bbbcsbb", "cbsbbbb", "bbbbcbs"];
const kind = { b: "sweep-bot", c: "sweep-caught", s: "sweep-safe" } as const;

export function BotSweep({ t }: { t: T }) {
  return (
    <figure>
      <div className="sweep-scene px-4 py-6 sm:px-10" aria-hidden="true">
        <div className="sweep-plane">
          {map
            .join("")
            .split("")
            .map((c, i) => (
              <span key={i} className={`sweep-tile ${kind[c as keyof typeof kind]}`}>
                <Icon name={c === "s" ? "shield" : c === "c" ? "lock" : "user"} className="h-1/2 w-1/2" />
              </span>
            ))}
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
        {(
          [
            ["bg-ink-200", "Bots removed"],
            ["bg-signal-400", "Real accounts caught"],
            ["bg-brand-500", "Protected accounts"],
          ] as const
        ).map(([color, label]) => (
          <span key={label} className="flex items-center gap-2">
            <span className={`h-3 w-3 rounded ${color}`} />
            {t(label)}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
