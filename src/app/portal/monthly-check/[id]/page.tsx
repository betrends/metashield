"use client";

// This month's compliance check for one protected account: 8 yes/no
// questions. Any "No" shows a quick fix and goes to the team for review.

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BrandLoader } from "@/components/BrandLoader";
import { fetchMonthlyChecks, type MonthlyChecksData } from "@/components/portal/MonthlyChecksCard";
import {
  MONTHLY_QUESTIONS,
  flaggedQuestions,
  monthlyStateLabel,
  needsClientAction,
  prettyDate,
  type MonthlyAnswers,
  type MonthlyState,
} from "@/lib/portal/monthly-checks";
import { contact } from "@/lib/site-config";

export default function MonthlyCheckPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<MonthlyChecksData | null | undefined>(undefined);
  const [answers, setAnswers] = useState<Partial<MonthlyAnswers>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<{ state: MonthlyState | null; answers: MonthlyAnswers } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMonthlyChecks().then((d) => {
      if (!cancelled) setData(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (data === undefined) return <BrandLoader size="page" label="Loading your check…" />;
  const account = data?.accounts.find((a) => a.id === params.id);

  if (!account) {
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <h1 className="text-lg font-semibold text-ink-900">No check for this account</h1>
          <p className="mt-1 text-sm text-ink-600">Monthly checks are for accounts protected by your package.</p>
        </Card>
      </div>
    );
  }

  const answeredAll = MONTHLY_QUESTIONS.every((q) => typeof answers[q.id] === "boolean");

  async function submit() {
    if (!answeredAll || !account) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/monthly-checks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accountId: account.id, answers }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { ok?: boolean; state?: MonthlyState | null; error?: string } | null;
    setSaving(false);
    if (!res?.ok || !body?.ok) {
      setError(body?.error || "Couldn't save your answers. Please try again.");
      return;
    }
    setSubmitted({ state: body.state ?? null, answers: answers as MonthlyAnswers });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Done: thank them, and show a quick fix for each "No".
  if (submitted) {
    const flagged = flaggedQuestions(submitted.answers);
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
              flagged.length ? "bg-risk-medium-bg text-risk-medium ring-risk-medium/30" : "bg-risk-low-bg text-risk-low ring-risk-low/30"
            }`}
          >
            {flagged.length ? `${flagged.length} to fix` : "All clear"}
          </span>
          <h1 className="mt-3 text-xl font-semibold text-ink-900">Thanks, your check for {account.handle} is in</h1>
          <p className="mt-1 text-sm text-ink-600">
            {flagged.length
              ? "Here's what to do about each \"No\". Our team has your answers and will contact you on WhatsApp."
              : "Everything looks good. Our team will confirm the account is still live and mark it Passed."}
          </p>
          {flagged.length ? (
            <ul className="mt-5 space-y-3">
              {flagged.map((q) => (
                <li key={q.id} className="rounded-2xl bg-risk-medium-bg/50 p-4 ring-1 ring-risk-medium/20">
                  <p className="text-sm font-semibold text-ink-900">{q.text}</p>
                  <p className="mt-1 text-sm text-ink-700">{q.tip}</p>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/portal">Back to dashboard</ButtonLink>
            {flagged.length ? (
              <ButtonLink
                href={`${contact.inquiriesWhatsapp}?text=${encodeURIComponent(`Hello MetaShield, I've done my monthly check for ${account.handle} and need help with what I answered "No" to.`)}`}
                variant="outline"
                target="_blank"
              >
                Message us on WhatsApp
              </ButtonLink>
            ) : null}
          </div>
        </Card>
      </div>
    );
  }

  // Not due right now: say where things stand.
  if (!needsClientAction(account.state)) {
    const s = monthlyStateLabel(account.state);
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/portal">Back to dashboard</BackLink>
        <Card className="mt-4 p-6">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${s.cls}`}>{s.label}</span>
          <h1 className="mt-3 text-xl font-semibold text-ink-900">Monthly check for {account.handle}</h1>
          <p className="mt-1 text-sm text-ink-600">{s.hint}</p>
        </Card>
      </div>
    );
  }

  const st = account.state;
  return (
    <div className="mx-auto max-w-2xl">
      <BackLink fallback="/portal">Back to dashboard</BackLink>
      <div className="mt-4">
        <p className="text-sm font-medium text-brand-700">
          Monthly compliance check · {account.platform}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">{account.handle}</h1>
        <p className={`mt-1 text-sm ${st.key === "overdue" ? "font-semibold text-risk-high" : "text-ink-500"}`}>
          {st.key === "overdue"
            ? `Overdue: this was due ${prettyDate(st.dueOn)}.`
            : `Due ${prettyDate(st.dueOn)}. Open the account on your phone and answer honestly; a "No" just means we help you fix it.`}
        </p>
      </div>

      <Card className="mt-5 divide-y divide-ink-100 p-0">
        {MONTHLY_QUESTIONS.map((q, i) => {
          const value = answers[q.id];
          return (
            <fieldset key={q.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <legend className="sr-only">{q.text}</legend>
              <p className="min-w-0 flex-1 text-sm text-ink-800">
                <span className="mr-1.5 font-semibold text-ink-400">{i + 1}.</span>
                {q.text}
              </p>
              <div className="flex gap-2" role="radiogroup" aria-label={q.text}>
                {[
                  { v: true, label: "Yes" },
                  { v: false, label: "No" },
                ].map((opt) => {
                  const on = value === opt.v;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt.v }))}
                      className={`min-w-14 rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                        on
                          ? opt.v
                            ? "bg-risk-low text-white ring-risk-low"
                            : "bg-risk-high text-white ring-risk-high"
                          : "bg-white text-ink-700 ring-ink-200 hover:ring-brand-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </Card>

      {error ? <p className="mt-4 text-sm font-medium text-risk-high">{error}</p> : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={!answeredAll || saving}>
          {saving ? "Sending…" : "Send my check"}
        </Button>
        {!answeredAll ? (
          <p className="text-xs text-ink-500">
            {MONTHLY_QUESTIONS.length - Object.keys(answers).length} left to answer
          </p>
        ) : null}
      </div>
    </div>
  );
}
