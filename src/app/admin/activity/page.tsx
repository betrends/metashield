"use client";

import { useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { Notice } from "@/components/portal/AuthCard";

type Entry = { id: string; actor_email: string; actor_role: string; action: string; target_type: string | null; target_id: string | null; detail: Record<string, unknown> | null; created_at: string };

// "payment.confirmed" → "Payment confirmed"
const words = (s: string) => {
  const t = s.replace(/[._]/g, " ").replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const say = (v: unknown): string => (v === true ? "on" : v === false ? "off" : Array.isArray(v) ? v.map((x) => words(String(x)).toLowerCase()).join(", ") : String(v));

export default function ActivityPage() {
  const [page, setPage] = useState(0);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [state, setState] = useState({ more: false, ready: true, failed: false, busy: true });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/activity?page=${page}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setEntries((prev) => (page ? [...(prev ?? []), ...d.entries] : d.entries));
        setState({ more: d.more, ready: d.ready, failed: false, busy: false });
      })
      .catch(() => !cancelled && setState((s) => ({ ...s, failed: true, busy: false })));
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <div className="max-w-4xl">
      <h1 className="dash-title">Activity</h1>
      <p className="mt-1 mb-6 text-ink-600">Who on the team did what, and when. Nobody can edit this list.</p>
      {state.failed ? <Notice tone="bad">Couldn&apos;t load the activity. Reload the page.</Notice> : null}
      {!state.ready ? <Notice tone="bad">Run database update 029 in Supabase to start recording activity.</Notice> : null}
      {!entries && state.busy ? <BrandLoader label="Loading…" /> : null}
      {entries && state.ready ? (
        <div className="dash-card">
          {entries.length ? (
            <ol className="-my-2 divide-y divide-ink-100">
              {entries.map((e) => (
                <li key={e.id} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900">{words(e.action)}</p>
                    <p className="text-sm break-words text-ink-600">
                      {Object.entries(e.detail ?? {})
                        .filter(([, v]) => v !== null && v !== "" && typeof v !== "object" || Array.isArray(v))
                        .map(([k, v]) => `${words(k)}: ${say(v)}`)
                        .join(", ") || (e.target_id ? `${words(e.target_type ?? "item")} ${e.target_id.slice(0, 8).toUpperCase()}` : "")}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm text-ink-500 sm:text-right">
                    <span className="block text-ink-700">{e.actor_email}</span>
                    {new Date(e.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-8 text-center text-ink-500">Nothing yet. Actions show here as your team works.</p>
          )}
        </div>
      ) : null}
      {state.more ? (
        <button
          type="button"
          disabled={state.busy}
          onClick={() => {
            setState((s) => ({ ...s, busy: true }));
            setPage((p) => p + 1);
          }}
          className="btn btn-quiet mt-5"
        >
          {state.busy ? "Loading…" : "Show older"}
        </button>
      ) : null}
    </div>
  );
}
