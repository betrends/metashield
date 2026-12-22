"use client";

// Small "🛡️ Protected · 8 accounts" badge with the live count of accounts
// MetaShield is protecting (same number as the homepage line). Hidden until
// the number is in, or if it's zero.

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";

export function ProtectedCountBadge({ className = "" }: { className?: string }) {
  const t = useT();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/protected-count")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: unknown } | null) => {
        if (!cancelled && d && typeof d.count === "number" && d.count > 0) setCount(d.count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (count === null) return null;
  return (
    <div className={`rounded-xl border border-brand-100 bg-surface px-4 py-2.5 shadow-lg ${className}`}>
      <p className="text-xs font-semibold text-brand-600">{t("🛡️ Protected")}</p>
      <p className="text-sm font-bold text-ink-900">
        {count.toLocaleString("en-NG")} {count === 1 ? t("account") : t("accounts")}
      </p>
    </div>
  );
}
