"use client";

// The MetaShield packages as cards (lib/portal/billing.ts), used on the
// pricing page, the Account Protection page and the client Packages page.
// "Get this package" goes to Korapay's payment page (lib/portal/
// start-package.ts); it falls back to WhatsApp if card payment isn't set up.
//
// Look: one sky-blue icon style for all, Elite featured on navy. Colours come
// from the theme (src/styles), so dark mode works by itself.

import { useRef, useState } from "react";
import { Icon, type IconName } from "@/components/site/Icon";
import { PACKAGES_DISCLAIMER, hasBonusMonth, hasFreeFirstMonth, plans, type Plan, usdOf, USD_NOTE } from "@/lib/portal/billing";
import { FREE_MONTH_USED_MESSAGE, packageWhatsAppUrl, startPackage, startPackageCheckout } from "@/lib/portal/start-package";

// currentStatus "trial": the client is in their free first month.
// freeMonthUsed: the client has already had a package, so no free trial.
type Props =
  | { mode: "public" }
  | { mode: "portal"; currentPlanId: string | null; currentStatus?: "active" | "cancelled" | "trial"; freeMonthUsed?: boolean };

const FEATURED = "elite";

const periodLabel: Record<Plan["period"], string> = { month: "/month", year: "/year", lifetime: "one-time" };

// How many of each account a package covers, when it's more than one.
const accountCount: Record<string, { ig?: number; fb?: number; ads?: number }> = {
  elite: { ig: 2 },
  biz: { ig: 3, fb: 3, ads: 3 },
};

const looks: Record<string, { icon: IconName; badge: string }> = {
  watch: { icon: "eye", badge: "Monthly" },
  elite: { icon: "shield", badge: "Monthly" },
  biz: { icon: "briefcase", badge: "Monthly" },
};

export function PackagesGrid(props: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  // kind "info": a note, not an error (e.g. the free trial was already used).
  const [errorFor, setErrorFor] = useState<{ id: string; message: string; kind?: "info" } | null>(null);
  const [freeMonthUsed, setFreeMonthUsed] = useState(props.mode === "portal" && !!props.freeMonthUsed);
  const rowRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  // Phones: which card is in view (for the dots under the swipe row).
  function onScroll() {
    const row = rowRef.current;
    const first = row?.firstElementChild as HTMLElement | null;
    if (!row || !first) return;
    const step = first.offsetWidth + 16; // card width + gap
    setActive(Math.max(0, Math.min(plans.length - 1, Math.round(row.scrollLeft / step))));
  }
  async function getPackage(plan: Plan, pay: boolean) {
    setErrorFor(null);
    setBusyId(String(plan.id));
    const message = pay ? await startPackageCheckout(plan) : await startPackage(plan);
    if (message === "free_month_used") {
      setFreeMonthUsed(true);
      setErrorFor({ id: String(plan.id), message: FREE_MONTH_USED_MESSAGE, kind: "info" });
      setBusyId(null);
      return;
    }
    if (message) {
      setErrorFor({ id: String(plan.id), message });
      setBusyId(null);
    }
    // Otherwise the page is moving on; keep the button busy.
  }
  function goTo(i: number) {
    const row = rowRef.current;
    const target = row?.children[i] as HTMLElement | undefined;
    if (row && target) row.scrollTo({ left: target.offsetLeft - row.offsetLeft - 16, behavior: "smooth" });
  }

  return (
    <div>
      {/* Phones and tablets: swipe sideways between the cards. Computers: all three side by side. */}
      <div
        ref={rowRef}
        onScroll={onScroll}
       
        className="-mx-4 flex items-start snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-5 sm:items-stretch [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {plans.map((plan) => {
          const isCurrent = props.mode === "portal" && props.currentPlanId === plan.id;
          const inFreeMonth = isCurrent && props.mode === "portal" && props.currentStatus === "trial";
          const offerFree = hasFreeFirstMonth(plan.id) && !freeMonthUsed && !isCurrent;
          const offerBonus = hasBonusMonth(plan.id) && !freeMonthUsed && !isCurrent;
          const featured = plan.id === FEATURED && !isCurrent;
          const dark = plan.id === FEATURED;
          const look = looks[String(plan.id)] ?? looks.watch;
          const n = accountCount[String(plan.id)] ?? {};
          const times = (k?: number) => (k && k > 1 ? `${k}× ` : "");
          return (
            <article
              key={plan.id}
              className={`relative flex w-[86%] shrink-0 snap-center flex-col rounded-3xl p-6 transition-transform duration-300 ease-(--ease-out) sm:w-[23rem] lg:w-auto lg:hover:-translate-y-1.5 ${
                dark ? "deep deep-ink shadow-(--shadow-lift)" : "border border-ink-100 bg-surface shadow-(--shadow-soft)"
              } ${isCurrent ? "ring-2 ring-brand-500" : ""}`}
            >
              {featured || isCurrent ? (
                <span
                  className={`absolute -top-3.5 left-6 rounded-full px-3.5 py-1 text-xs font-semibold whitespace-nowrap text-on-brand ${
                    isCurrent ? "bg-brand-400" : "bg-signal-400"
                  }`}
                >
                  {isCurrent ? (inFreeMonth ? "Your free trial" : "Your package") : "Recommended"}
                </span>
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-400 text-on-brand">
                  <Icon name={look.icon} className="h-5.5 w-5.5" />
                </span>
                <span className="text-sm text-ink-500">{look.badge}</span>
              </div>
              <h3 className="font-display mt-5 text-xl font-medium tracking-tight text-ink-900">{plan.name.replace("MetaShield ", "")}</h3>
              <p className="mt-1 min-h-10 text-sm leading-5 text-ink-500">{plan.tagline}</p>

              <div className={`mt-4 ${plans.some((p) => hasFreeFirstMonth(p.id) || hasBonusMonth(p.id)) ? "sm:min-h-[8rem]" : ""}`}>
                {offerFree || offerBonus ? (
                  <span className="mb-2 inline-block rounded-full bg-signal-100 px-3 py-1 text-xs font-semibold text-[#8f3a08]">
                    {offerFree ? "2 weeks free" : "+2 weeks free"}
                  </span>
                ) : null}
                <p className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="t-num text-4xl font-medium text-ink-900">{plan.price}</span>
                  <span className="text-sm whitespace-nowrap text-ink-500">{periodLabel[plan.period]}</span>
                </p>
                <p className="mt-1 text-sm text-ink-600">
                  ≈ {usdOf(plan.priceKobo)} {plan.period === "lifetime" ? "one-time" : periodLabel[plan.period]}
                </p>
                {offerFree ? (
                  <p className="mt-1 text-sm font-medium text-ink-800">₦0 today, no card needed. Then {plan.price}/month</p>
                ) : offerBonus ? (
                  <p className="mt-1 text-sm font-medium text-ink-800">2 extra weeks free on your first package</p>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <CoverChip on={plan.covers.instagram} label={`${times(n.ig)}Instagram`} />
                <CoverChip on={plan.covers.facebook} label={`${times(n.fb)}Facebook`} />
                <CoverChip on={plan.covers.ads} label={`${times(n.ads)}Meta ads`} />
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-2xl bg-brand-50 px-4 py-3">
                <Icon name="shield" className="mt-0.5 h-5 w-5 text-brand-600" />
                <p className="text-sm leading-snug font-semibold text-ink-900">
                  Account recovery at no extra cost
                  <span className="mt-0.5 block font-normal text-ink-600">For hacked or suspended accounts, not ones already disabled</span>
                  {offerFree || inFreeMonth ? <span className="mt-0.5 block font-normal text-ink-600">Starts after your first payment</span> : null}
                </p>
              </div>

              <ul className="mt-5 flex-1 space-y-2.5 border-t border-ink-100 pt-5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm leading-snug text-ink-700">
                    <Icon name="check" className="mt-0.5 h-4 w-4 text-brand-600" />
                    {f}
                  </li>
                ))}
              </ul>

              {plan.note ? <p className="mt-5 text-sm leading-relaxed text-ink-500">{plan.note}</p> : null}
              <div className="mt-6">
                <PackageButton
                  plan={plan}
                  isCurrent={isCurrent && !inFreeMonth}
                  label={inFreeMonth ? `Pay ${plan.price} to keep it` : offerFree ? "Start my free trial" : "Get this package"}
                  busyLabel={offerFree ? "Starting…" : "Opening payment…"}
                  busy={busyId === plan.id}
                  disabled={busyId !== null}
                  onClick={() => getPackage(plan, !offerFree)}
                />
                {errorFor?.id === plan.id ? (
                  <p
                    className={`mt-3 text-sm leading-relaxed ${errorFor.kind === "info" ? "text-ink-700" : "text-risk-high"}`}
                    role="alert"
                  >
                    {errorFor.message}{" "}
                    <a href={packageWhatsAppUrl(plan)} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                      Questions? WhatsApp us
                    </a>
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {/* Phones: dots + hint */}
      <div className="mt-3 flex flex-col items-center gap-2 lg:hidden">
        <div className="flex">
          {plans.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Show ${p.name}`}
              onClick={() => goTo(i)}
              className="grid h-8 w-8 place-items-center"
            >
              <span className={`h-2 rounded-full transition-all ${i === active ? "w-6 bg-brand-600" : "w-2 bg-ink-300"}`} />
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-400">Swipe to see all {plans.length} packages</p>
      </div>

      <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-ink-500">{USD_NOTE}</p>
      <p className="mx-auto mt-3 max-w-3xl text-center text-sm leading-relaxed text-ink-500">
        {PACKAGES_DISCLAIMER.replace(/^Important: /, "")}
      </p>
    </div>
  );
}

// Only what the package covers is shown (the note under the list says what isn't).
function CoverChip({ on, label }: { on: boolean; label: string }) {
  if (!on) return null;
  return <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-brand-800">{label}</span>;
}

function PackageButton({
  plan,
  isCurrent,
  label,
  busyLabel,
  busy,
  disabled,
  onClick,
}: {
  plan: Plan;
  isCurrent: boolean;
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  if (isCurrent) return <span className="btn btn-quiet w-full">Current package</span>;
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={`${label}: ${plan.name}`} className="btn btn-primary w-full">
      {busy ? busyLabel : label}
      {busy ? null : <Icon name="arrow" className="h-4 w-4" />}
    </button>
  );
}
