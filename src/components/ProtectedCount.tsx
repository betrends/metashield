"use client";

// Homepage line: "120 accounts protected by MetaShield right now". The
// number is live (refreshed about hourly); nothing shows until it's in, or
// if it's zero. The space is kept so the page doesn't jump.

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";

export function ProtectedCount() {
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

  return (
    <div className="mt-5 h-6" aria-live="polite">
      {count !== null ? (
        <p className="flex items-center gap-2 text-sm text-ink-600">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full motion-reduce:hidden bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span>
            <strong className="font-semibold text-ink-900">{count.toLocaleString("en-NG")}</strong>{" "}
            {count === 1 ? t("account protected by MetaShield right now") : t("accounts protected by MetaShield right now")}
          </span>
        </p>
      ) : null}
    </div>
  );
}
