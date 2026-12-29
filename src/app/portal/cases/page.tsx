"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PaymentStatusBadge } from "@/components/portal/PaymentStatusBadge";
import { fetchCases, migratePendingLocalRecords, type PortalCase } from "@/lib/portal/data";
import { BrandLoader } from "@/components/BrandLoader";

export default function PortalCasesPage() {
  const [cases, setCases] = useState<PortalCase[] | "loading">("loading");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      await migratePendingLocalRecords();
      const result = await fetchCases();
      if (!cancelled) setCases(result);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="dash-title">Recovery cases</h1>
          <p className="mt-1 text-ink-600">Every case is saved here. We work on it with you on WhatsApp.</p>
        </div>
        <Link href="/portal/cases/new" className="btn btn-primary">
          Start recovery
        </Link>
      </div>

      {cases === "loading" ? (
        <BrandLoader label="Loading your cases…" />
      ) : cases.length === 0 ? (
        <Card className="mt-8 flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-ink-600">No cases, and we hope it stays that way.</p>
        </Card>
      ) : (
        <div className="mt-8 space-y-3">
          {cases.map((c) => (
            <Link key={c.id} href={`/portal/cases/${c.id}`}>
              <Card className="flex flex-col gap-3 transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-xs font-semibold text-brand-700">
                    Case #{c.id.slice(0, 8).toUpperCase()}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-ink-900">{c.title}</p>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {c.platform} · {c.accountHandle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <PaymentStatusBadge payment={c.payment} />
                  <span className="w-fit rounded-full bg-risk-medium-bg px-2.5 py-1 text-xs font-semibold text-risk-medium">
                    {c.stage}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
