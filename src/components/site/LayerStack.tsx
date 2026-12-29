import type { T } from "@/lib/i18n/translate";
import { Icon, type IconName } from "./Icon";
import { PlatformMark } from "./PlatformMark";

const layers: { icon: IconName; title: string; text: string; plate: string }[] = [
  {
    icon: "bell",
    title: "Someone to call",
    text: "If something breaks through, an emergency request opens a case and alerts our team straight away.",
    plate: "linear-gradient(135deg, rgb(255 208 176 / .92), rgb(255 149 87 / .88))",
  },
  {
    icon: "mask",
    title: "Impersonation checks",
    text: "We look for copycat profiles and fake pages using your name, so your audience isn't scammed and you aren't reported for it.",
    plate: "linear-gradient(135deg, rgb(225 241 254 / .9), rgb(150 208 251 / .82))",
  },
  {
    icon: "policy",
    title: "Policy risk review",
    text: "Warnings, flagged posts and ad disapprovals add up. We go through them with you and fix what's likely to trigger a review.",
    plate: "linear-gradient(135deg, rgb(195 228 253 / .92), rgb(98 184 247 / .86))",
  },
  {
    icon: "key",
    title: "Sign-in security",
    text: "Two-factor set up properly, recovery email and phone confirmed, and suspicious logins and connected apps reviewed.",
    plate: "linear-gradient(135deg, rgb(98 184 247 / .94), rgb(15 116 196 / .9))",
  },
];

/** Isometric layers that lift apart as the section scrolls in. */
export function LayerStack({ t }: { t: T }) {
  return (
    <div className="grid gap-x-16 lg:grid-cols-2">
      <div className="iso-scene grid h-[27rem] place-items-center self-start sm:h-[34rem] lg:sticky lg:top-24" aria-hidden="true">
        <div className="iso-stage translate-y-24">
          <div
            className="iso-plate !border-ink-700 ms-dark bg-[#0c1c2f] text-white"
            style={{ "--i": 0 } as React.CSSProperties}
          >
            <span className="flex gap-4">
              <PlatformMark name="instagram" className="h-12 w-12" />
              <PlatformMark name="facebook" className="h-12 w-12" />
            </span>
          </div>
          {[...layers].reverse().map((layer, i) => (
            <div
              key={layer.title}
              className={`iso-plate ${i === 0 ? "text-white" : "text-ink-900"}`}
              style={{ "--i": i + 1, background: layer.plate } as React.CSSProperties}
            >
              <Icon name={layer.icon} className="h-16 w-16" />
            </div>
          ))}
        </div>
      </div>
      <ol className="lg:py-16">
        {layers.map((layer, i) => (
          <li key={layer.title} className="reveal border-t border-ink-200 py-8 first:border-t-0 lg:py-10">
            <div className="flex items-center gap-4">
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-900 ${
                  i === 0 ? "bg-signal-300" : "bg-brand-200"
                }`}
              >
                <Icon name={layer.icon} />
              </span>
              <h3 className="t-card !text-2xl">{t(layer.title)}</h3>
            </div>
            <p className="t-lead mt-4 max-w-lg">{t(layer.text)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
