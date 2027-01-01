// MetaShield packages: the single list every page reads (pricing page,
// Account Protection page, client Billing page, admin). Real subscription
// and invoice state lives in Supabase (subscriptions/invoices tables) —
// see lib/portal/subscriptions.ts.
//
// Card payment (Korapay) stays hidden until NEXT_PUBLIC_KORAPAY_ENABLED is
// "true" in Vercel. Until then clients ask for a package on WhatsApp and the
// admin switches it on from the client's page (Activate package).

// "biz" is MetaShield Business (₦25,000/month). Its id isn't "business"
// because an old, retired plan already used that id.
export type PlanId = "watch" | "elite" | "biz" | "annual" | "lifetime";
// Plans sold before October 2026 — only kept so old records still display.
export type LegacyPlanId = "basic" | "professional" | "business" | "one_time";
export type AnyPlanId = PlanId | LegacyPlanId;

export type Period = "month" | "year" | "lifetime";

export type Plan = {
  id: AnyPlanId;
  name: string;
  price: string;
  priceKobo: number;
  priceSuffix?: string;
  period: Period;
  tagline: string;
  description: string;
  features: string[];
  note?: string;
  // Recoveries included at no extra recovery fee (eligible cases).
  covers: { instagram: boolean; facebook: boolean; ads: boolean };
  highlighted?: boolean;
};

export const PACKAGES_HEADLINE = "One Subscription. Account Recovery at No Extra Cost.";

export const PACKAGES_DISCLAIMER =
  "Account recovery is provided at no additional recovery service fee for eligible cases covered by your plan. Recovery, appeal approval, and restriction removal are not guaranteed. Meta makes the final decisions. All packages are subject to MetaShield's terms and conditions.";

// The packages on sale.
export const plans: Plan[] = [
  {
    id: "watch",
    name: "MetaShield Watch",
    price: "₦10,000",
    priceKobo: 10_000_00,
    priceSuffix: "/month",
    period: "month",
    tagline: "Free Instagram & Facebook account recovery",
    description: "For one Instagram and one Facebook account.",
    features: [
      "One registered Instagram account",
      "One registered Facebook account",
      "Help with account access issues",
      "Guidance through available recovery and appeal processes",
      "Monthly account security check",
      "Help with account warnings and security settings",
    ],
    covers: { instagram: true, facebook: true, ads: false },
  },
  {
    id: "elite",
    name: "MetaShield Elite",
    price: "₦15,000",
    priceKobo: 15_000_00,
    priceSuffix: "/month",
    period: "month",
    tagline: "Free account recovery + ad account issue support",
    description: "Two Instagram accounts, one Facebook and one Meta advertising account.",
    features: [
      "Two registered Instagram accounts",
      "One registered Facebook account",
      "One registered Meta advertising account",
      "Help with eligible Meta advertising issues",
      "Guidance on advertising restrictions and access problems",
      "Help understanding available advertising reviews and appeals",
      "Monthly account security check",
      "Priority support during published support hours",
    ],
    note: "Advertising budgets and third-party charges are not included.",
    covers: { instagram: true, facebook: true, ads: true },
  },
  {
    id: "biz",
    name: "MetaShield Business",
    price: "₦25,000",
    priceKobo: 25_000_00,
    priceSuffix: "/month",
    period: "month",
    tagline: "For brands and teams running several accounts",
    description: "Up to three Instagram, three Facebook and three Meta advertising accounts.",
    features: [
      "Up to three registered Instagram accounts",
      "Up to three registered Facebook accounts",
      "Up to three registered Meta advertising accounts",
      "Help with eligible Meta advertising issues",
      "Guidance on advertising restrictions and access problems",
      "Help understanding available advertising reviews and appeals",
      "Monthly account security check",
      "Priority support during published support hours",
    ],
    note: "Advertising budgets and third-party charges are not included.",
    covers: { instagram: true, facebook: true, ads: true },
  },
];

// No longer sold. Clients who already have one keep it, with everything it
// covers, and can still renew it.
export const retiredPlans: Plan[] = [
  {
    id: "annual",
    name: "MetaShield Annual Plan",
    price: "₦120,000",
    priceKobo: 120_000_00,
    priceSuffix: "/year",
    period: "year",
    tagline: "12 months of account recovery support",
    description: "Two Instagram and two Facebook accounts for a full year.",
    features: [
      "Two registered Instagram accounts",
      "Two registered Facebook accounts",
      "Help with eligible account access issues",
      "Guidance through available recovery and appeal processes",
      "Account security guidance",
    ],
    note: "Meta advertising account support is not included unless agreed separately in writing.",
    covers: { instagram: true, facebook: true, ads: false },
  },
  {
    id: "lifetime",
    name: "MetaShield Lifetime Plan",
    price: "₦500,000",
    priceKobo: 500_000_00,
    priceSuffix: "one-time",
    period: "lifetime",
    tagline: "Lifetime account recovery & ongoing support",
    description: "Pay once — no monthly or annual renewal fees.",
    features: [
      "One registered Instagram account",
      "One registered Facebook account",
      "One registered Meta advertising account",
      "Help with eligible advertising account access issues and restrictions",
      "Guidance through available recovery, review, and appeal processes",
      "Monthly account security check",
      "Priority support during published support hours",
      "No monthly or annual subscription renewal fees",
    ],
    note: "Advertising budgets and third-party charges are not included.",
    covers: { instagram: true, facebook: true, ads: true },
  },
];

export const PLAN_IDS: PlanId[] = [...plans, ...retiredPlans].map((p) => p.id as PlanId);

const legacyPlans: Plan[] = [
  { id: "basic", name: "Basic (old plan)", price: "₦50,000", priceKobo: 50_000_00, priceSuffix: "/mo", period: "month", tagline: "", description: "", features: [], covers: { instagram: false, facebook: false, ads: false } },
  { id: "professional", name: "Professional (old plan)", price: "₦70,000", priceKobo: 70_000_00, priceSuffix: "/mo", period: "month", tagline: "", description: "", features: [], covers: { instagram: false, facebook: false, ads: false } },
  { id: "business", name: "Business (old plan)", price: "₦100,000", priceKobo: 100_000_00, priceSuffix: "/mo", period: "month", tagline: "", description: "", features: [], covers: { instagram: false, facebook: false, ads: false } },
  { id: "one_time", name: "Annual Protection (old plan)", price: "₦200,000", priceKobo: 200_000_00, priceSuffix: "/yr", period: "year", tagline: "", description: "", features: [], covers: { instagram: false, facebook: false, ads: false } },
];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as string[]).includes(value);
}

/** Can this be bought by someone who doesn't already have it? */
export function isOnSale(id: unknown): boolean {
  return plans.some((p) => p.id === id);
}

export function getPlan(id: AnyPlanId | string): Plan {
  return plans.find((p) => p.id === id) ?? retiredPlans.find((p) => p.id === id) ?? legacyPlans.find((p) => p.id === id) ?? plans[0];
}

// When a package bought now runs out (null = never, for Lifetime).
export function planEndsOn(plan: Plan, from: Date = new Date()): string | null {
  if (plan.period === "lifetime") return null;
  const d = new Date(from);
  if (plan.period === "year") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

// ── Free trial: switched off ────────────────────────────────────────────
// There is no free trial and no Annual bonus: every package starts with a
// payment. (To bring one back, list the packages here and set the length.)
// Clients who started a free month earlier keep it until it ends — their
// subscriptions show as "trial".
export const FREE_TRIAL_DAYS = 14;
export const FREE_MONTH_PLAN_IDS: string[] = [];
export const BONUS_MONTH_PLAN_IDS: string[] = [];

export function hasFreeFirstMonth(id: unknown): boolean {
  return typeof id === "string" && FREE_MONTH_PLAN_IDS.includes(id);
}

export function hasBonusMonth(id: unknown): boolean {
  return typeof id === "string" && BONUS_MONTH_PLAN_IDS.includes(id);
}

// The free trial's length (also the Annual bonus for new clients).
export function addFreeTrial(iso: string): string {
  return new Date(new Date(iso).getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

// ── Free recovery: suspended accounts only ──────────────────────────────
// A package's free recovery covers accounts that are hacked or still
// suspended.
// Accounts Meta has already disabled aren't included: the usual recovery
// fee applies to those.
export const FREE_RECOVERY_NOTE =
  "Free recovery is for accounts that are hacked or still suspended. Accounts that are already disabled aren't included.";
// "Appeal already rejected" means the account is disabled too. The issue can
// carry the client's own words after it ("Disabled. It happened on Monday").
const NOT_FREE_ISSUE = /^\s*((account )?disabled|appeal already rejected)\b/i;
export function freeRecoveryApplies(issue: string | null | undefined): boolean {
  return !NOT_FREE_ISSUE.test(issue ?? "");
}

export function addOneMonth(iso: string): string {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

// ── Dollar prices ──────────────────────────────────────────────────────
// Shown next to the Naira price for clients abroad. Clients are always
// charged in Naira; a foreign card is converted by the client's bank.
// Update NGN_PER_USD when the rate moves (official rate ≈ ₦1,396/$1 on
// 11 Dec 2026). Amounts are rounded to whole dollars.
export const NGN_PER_USD = 1400;
export function usdOf(kobo: number): string {
  return `$${Math.round(kobo / 100 / NGN_PER_USD).toLocaleString("en-US")}`;
}
// "₦10,000/month (≈ $7)" — the cheapest package, for "from …" lines.
export const FROM_PRICE_USD = usdOf(10_000_00);
export const USD_NOTE = "Dollar prices are approximate. You're charged in Naira, and your bank converts it at its own rate.";

// Monthly value of a package, for revenue figures (Lifetime counts as 0
// recurring revenue — it's a one-off payment).
export function monthlyValueKobo(plan: Plan): number {
  if (plan.period === "year") return Math.round(plan.priceKobo / 12);
  if (plan.period === "lifetime") return 0;
  return plan.priceKobo;
}

// Which kind of account a case is about, for package coverage.
export function coverageKind(platform: string): "instagram" | "facebook" | "ads" | null {
  const p = platform.trim().toLowerCase();
  if (p === "instagram") return "instagram";
  if (p === "facebook" || p === "messenger") return "facebook";
  if (p === "meta business" || p === "meta ads" || p.includes("ad account")) return "ads";
  return null;
}

// Whether an active package covers a new recovery case on this platform.
export function packageCovers(plan: Plan, platform: string): boolean {
  const kind = coverageKind(platform);
  return kind ? plan.covers[kind] : false;
}

// Card checkout (server-side check): on when the Paystack or Korapay secret
// key is set in Vercel (Paystack is used first). Setting NEXT_PUBLIC_KORAPAY_ENABLED to "false" switches it
// off again without removing the key. In the browser the key is never
// visible, so pages ask the server (POST /api/subscribe) instead.
export function cardPaymentsEnabled(): boolean {
  const paystack = !!process.env.PAYSTACK_SECRET_KEY && process.env.NEXT_PUBLIC_PAYSTACK_ENABLED !== "false";
  const korapay = !!process.env.KORAPAY_SECRET_KEY && process.env.NEXT_PUBLIC_KORAPAY_ENABLED !== "false";
  return paystack || korapay;
}

// WhatsApp message asking for a package (used while card payment is off).
export function packageWhatsAppText(plan: Plan): string {
  return `Hello MetaShield, I'd like to get the ${plan.name} package (${plan.price}${
    plan.period === "lifetime" ? " one-time" : plan.priceSuffix ?? ""
  }).`;
}
