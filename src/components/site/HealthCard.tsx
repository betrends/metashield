import type { T } from "@/lib/i18n/translate";
import { RiskBadge, type RiskLevel } from "@/components/ui/RiskBadge";

const rows: { label: string; level: RiskLevel }[] = [
  { label: "Account status", level: "low" },
  { label: "Policy compliance", level: "medium" },
  { label: "Security", level: "low" },
  { label: "Advertising", level: "high" },
  { label: "Business assets", level: "medium" },
];

const SCORE = 68;
const ARC = Math.PI * 80;

/** Sample health report. Always shown with its "sample" note. */
export function HealthCard({ t }: { t: T }) {
  return (
    <div className="panel p-7 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold text-ink-900">{t("Account Health Score")}</p>
        <span className="text-sm text-ink-400">{t("Sample report")}</span>
      </div>
      <div className="relative mx-auto mt-6 w-full max-w-64">
        <svg viewBox="0 0 200 110" className="w-full" fill="none" strokeWidth="14" strokeLinecap="round" aria-hidden="true">
          <path d="M20 100a80 80 0 0 1 160 0" stroke="var(--color-brand-100)" />
          <path
            d="M20 100a80 80 0 0 1 160 0"
            stroke="var(--color-brand-400)"
            strokeDasharray={`${(SCORE / 100) * ARC} ${ARC}`}
          />
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-center">
          <span className="t-num text-6xl font-medium leading-none text-ink-900">{SCORE}</span>
          <span className="text-ink-400">/100</span>
        </p>
      </div>
      <ul className="mt-7 divide-y divide-ink-100">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between py-3">
            <span>{t(row.label)}</span>
            <RiskBadge level={row.level} />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-400">
        {t("This score reflects our own internal assessment methodology. It is not an official score issued by Meta or any other platform.")}
      </p>
    </div>
  );
}
