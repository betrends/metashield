import type { T } from "@/lib/i18n/translate";
import { Icon } from "./Icon";

const events = [
  { date: "Aug 18", event: "Case submitted", done: true },
  { date: "Aug 18", event: "Documents received", done: true },
  { date: "Aug 19", event: "Initial assessment", done: true },
  { date: "Aug 20", event: "Appeal submitted", done: true },
  { date: "Aug 21", event: "Awaiting response", done: false },
];

/** Sample case timeline, as clients see it in the portal. */
export function CaseCard({ t }: { t: T }) {
  return (
    <div className="panel p-7 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-400">{t("Sample case")}</p>
          <p className="t-card mt-1">{t("Instagram Account Recovery")}</p>
        </div>
        <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-800">{t("Under Review")}</span>
      </div>
      <ol className="mt-7">
        {events.map((item, i) => (
          <li key={item.event} className="relative flex gap-4 pb-6 last:pb-0">
            {i < events.length - 1 ? <span className="absolute top-7 bottom-0 left-[13px] w-0.5 bg-brand-200" /> : null}
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                item.done ? "bg-brand-400 text-on-brand" : "border-2 border-dashed border-ink-300"
              }`}
            >
              {item.done ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
            </span>
            <p className="flex flex-1 justify-between gap-4 pt-0.5">
              <span className={item.done ? "font-medium text-ink-900" : ""}>{t(item.event)}</span>
              <span className="text-sm text-ink-400">{t(item.date)}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
