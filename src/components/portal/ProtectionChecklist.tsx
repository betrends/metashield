"use client";

// The protection checklist: six steps to do on each protected account,
// ticked off here. Each step raises the client's account health. Comes
// with a package. Lives on its own page (Protection checklist in the
// sidebar); the dashboard shows the progress.

import { Icon } from "@/components/site/Icon";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { BrandLoader } from "@/components/BrandLoader";
import { CHECKLIST_DO } from "@/lib/protection-steps";
import { CHECKLIST_TOTAL, fetchChecklistDone, healthWithChecklist, setChecklistStep } from "@/lib/portal/checklist";
import { fetchSubscription } from "@/lib/portal/subscriptions";
import type { InstagramStep } from "@/lib/instagram-links";

export function ProtectionChecklist() {
  const [state, setState] = useState<"loading" | "no-package" | "ready">("loading");
  const [checklistDone, setChecklistDone] = useState<Set<InstagramStep>>(new Set());
  const [savingStep, setSavingStep] = useState<InstagramStep | null>(null);
  const [checklistError, setChecklistError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchSubscription().catch(() => null), fetchChecklistDone().catch(() => new Set<InstagramStep>())]).then(([sub, done]) => {
      if (cancelled) return;
      const hasPackage = !!sub && (sub.status === "active" || sub.status === "trial");
      setChecklistDone(done);
      setState(hasPackage ? "ready" : "no-package");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleStep(step: InstagramStep) {
    const done = !checklistDone.has(step);
    setSavingStep(step);
    setChecklistError(null);
    // Update straight away so the score moves as they tick; undo if saving fails.
    setChecklistDone((prev) => {
      const next = new Set(prev);
      if (done) next.add(step);
      else next.delete(step);
      return next;
    });
    try {
      await setChecklistStep(step, done);
    } catch {
      setChecklistDone((prev) => {
        const next = new Set(prev);
        if (done) next.delete(step);
        else next.add(step);
        return next;
      });
      setChecklistError("That didn't save. Check your connection and try again.");
    } finally {
      setSavingStep(null);
    }
  }

  if (state === "loading") return <BrandLoader label="Loading your checklist…" />;

  if (state === "no-package") {
    return (
      <Card className="mt-6 p-6">
        <p className="text-sm font-semibold text-ink-900">The protection checklist comes with a package</p>
        <p className="mt-1 text-sm text-ink-600">
          Six steps that make your accounts much harder to hack or restrict, tracked here. Each one raises your account health.
        </p>
        <ButtonLink href="/portal/billing" className="mt-4">
          Choose a package
        </ButtonLink>
      </Card>
    );
  }

  const doneCount = checklistDone.size;
  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600">
          <span className="text-2xl font-semibold text-ink-900">{doneCount}</span> of {CHECKLIST_TOTAL} done
          {doneCount === CHECKLIST_TOTAL ? " · well protected" : ` · all six takes your health to ${healthWithChecklist(0, CHECKLIST_TOTAL)}`}
        </p>
        <div className="flex w-full gap-1.5 sm:w-56" aria-hidden="true">
          {CHECKLIST_DO.map((step) => (
            <span
              key={step.ig}
              className={`h-2 flex-1 rounded-full transition-colors duration-500 ${checklistDone.has(step.ig) ? "bg-risk-low" : "bg-ink-100"}`}
            />
          ))}
        </div>
      </div>
        <Card className="mt-4 divide-y divide-ink-100 !p-0">
          {CHECKLIST_DO.map((step, i) => {
            const done = checklistDone.has(step.ig);
            return (
            <div key={step.ig} className={`flex flex-col gap-3 px-4 py-4 transition-colors sm:px-5 sm:flex-row sm:items-center sm:justify-between ${done ? "bg-risk-low-bg/40" : ""}`}>
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-on-brand transition-colors ${done ? "bg-risk-low" : "bg-brand-400"}`}
                >
                  {done ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">
                    <Icon name={step.icon} className="mr-1.5 inline h-4.5 w-4.5 align-[-0.2em] text-brand-600" />
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">{step.how}</p>
                </div>
              </div>
              <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:self-center">
                {!done ? (
                  <a
                    href={`/go/instagram?step=${step.ig}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-brand-200 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 sm:px-3.5"
                  >
                    Open Instagram app
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => toggleStep(step.ig)}
                  disabled={savingStep === step.ig}
                  aria-pressed={done}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 sm:px-3.5 ${
                    done
                      ? "bg-risk-low text-on-brand hover:bg-risk-low/90"
                      : "bg-brand-400 text-on-brand hover:opacity-90"
                  }`}
                >
                  {done ? "Done ✓" : "Mark as done"}
                </button>
              </div>
            </div>
            );
          })}
        </Card>
      {checklistError ? <p className="mt-2 text-sm font-medium text-risk-high">{checklistError}</p> : null}
    </div>
  );
}
