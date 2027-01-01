import { recoveryWhatsappUrl } from "@/lib/site-config";
// What the admin can change in a bulk email (Admin → Email users), with
// the original packages announcement as the starting point. Used by the
// page (form + defaults) and the server (checks every field before it goes
// into an email).

export type BroadcastLink = "packages" | "billing" | "health_check" | "eligibility" | "sign_up" | "custom";

export type BroadcastContent = {
  label: string; // small coloured tag above the headline (optional)
  headline: string; // {name} becomes the person's first name
  intro: string; // text in the dark box under the headline
  message: string; // extra paragraphs under the box (optional)
  showComparison: boolean; // "Without a package / With a package ₦0" boxes
  showIncluded: boolean; // "Every package includes" list
  showPackages: boolean; // the packages and prices
  freeMonthTags: boolean; // "2 weeks free" tags on the monthly packages
  lightLook: boolean; // light card + Instagram colours (like the app-opener page)
  buttonText: string;
  buttonLink: BroadcastLink;
  customLink: string; // used when buttonLink is "custom"
  ps: string; // P.S. line (optional)
};

export const BROADCAST_LIMITS = {
  label: 40,
  headline: 140,
  intro: 600,
  message: 3000,
  buttonText: 40,
  customLink: 300,
  ps: 300,
} as const;

export const DEFAULT_BROADCAST_CONTENT: BroadcastContent = {
  label: "🛡️ New from MetaShield",
  headline: "{name}, account recovery now comes at no extra cost.",
  intro:
    "Get one MetaShield package and if your Instagram or Facebook is ever **hacked or suspended**, our team handles the recovery — with no recovery fee on top. (Accounts that are already disabled aren't included.)",
  message: "",
  showComparison: true,
  showIncluded: true,
  showPackages: true,
  freeMonthTags: false,
  lightLook: false,
  buttonText: "See the packages →",
  buttonLink: "packages",
  customLink: "",
  ps: "Accounts get hacked and disabled without warning. Protection only works if it's in place before something goes wrong.",
};

// Ready-made email: protect your account (Watch, Elite, Business).
export const FREE_MONTH_SUBJECT = "Is your Instagram protected?";

export const FREE_MONTH_BROADCAST_CONTENT: BroadcastContent = {
  label: "MetaShield · Account protection",
  headline: "{name}, if your Instagram got suspended tonight, could you get it back?",
  intro: "",
  message:
    "**MetaShield protects your accounts before something goes wrong.**\n\n{compare}\n\nPackages start from **₦10,000 a month** (about $7), and account recovery is included at no extra cost.",
  showComparison: true,
  showIncluded: false,
  showPackages: false,
  freeMonthTags: false,
  lightLook: true,
  buttonText: "Protect my account →",
  buttonLink: "packages",
  customLink: "",
  ps: "Protection only works if it's in place before something goes wrong.",
};

// Ready-made email: clients whose package doesn't renew by itself yet
// (sent to the "automatic payment off" audience).
export const AUTOPAY_SUBJECT = "Switch on automatic payment for your MetaShield package";

export const AUTOPAY_BROADCAST_CONTENT: BroadcastContent = {
  label: "MetaShield · Your package",
  headline: "{name}, keep your protection running without lifting a finger.",
  intro: "",
  message:
    "Your MetaShield package is active, but it doesn't renew by itself yet. If it runs out, your accounts stop being protected until you pay again.\n\n**Switching on automatic payment takes one step:** open your Packages page and tap **Renew**. You pay by card, and the new period is **added on top of the days you have left**, so you lose nothing.\n\nAfter that, your card is charged automatically when your package is due. You can turn it off any time from the same page.",
  showComparison: false,
  showIncluded: false,
  showPackages: false,
  freeMonthTags: false,
  lightLook: true,
  buttonText: "Switch on automatic payment",
  buttonLink: "billing",
  customLink: "",
  ps: "Rather pay another way, or have a question? Message us on WhatsApp: 0707 765 3808.",
};

// Ready-made email: New Year greeting to every registered client.
export const NEW_YEAR_SUBJECT = "Happy New Year from MetaShield 🎉";

export const NEW_YEAR_BROADCAST_CONTENT: BroadcastContent = {
  label: "Happy New Year 2027",
  headline: "{name}, happy New Year from all of us at MetaShield.",
  intro: "",
  message:
    "Thank you for trusting us with something you've worked hard to build. Your page holds your customers, your memories and, for many of you, your income. We don't take that lightly.\n\n**Start 2027 with a safer account. It takes about 10 minutes:**\n\n1. Change your Instagram and Facebook passwords to ones you don't use anywhere else.\n\n2. Turn on two-factor authentication.\n\n3. Make sure the email and phone number on your account are ones you can still open.\n\n4. Remove any device or app you don't recognise.\n\n**Please save our official number: 0707 765 3808.** It's now our only number for calls and WhatsApp. We will never ask for your password or login codes, so if anyone does, it isn't us.\n\nWe wish you a year of growth, good customers and no account problems.\n\n**The MetaShield team**",
  showComparison: false,
  showIncluded: false,
  showPackages: false,
  freeMonthTags: false,
  lightLook: true,
  buttonText: "Check my account for free",
  buttonLink: "health_check",
  customLink: "",
  ps: "Know someone who runs their business on Instagram? Forward this to them. It could save their page.",
};

export const BROADCAST_LINKS: { value: BroadcastLink; label: string; path: string }[] = [
  { value: "packages", label: "Packages page", path: "/pricing#packages" },
  { value: "billing", label: "Their Packages page (signed in)", path: "/portal/billing" },
  { value: "health_check", label: "Free account health check", path: "/check-my-account" },
  // Kept as "eligibility" so older saved emails still work; recovery is on WhatsApp now.
  { value: "eligibility", label: "Recovery on WhatsApp", path: "/recovery-eligibility" },
  { value: "sign_up", label: "Sign up page", path: "/portal/login?mode=sign-up" },
  { value: "custom", label: "Another link…", path: "" },
];

function text(v: unknown, max: number, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);
}

// Only full https links (or http) are allowed for "Another link".
export function cleanLink(v: unknown): string {
  const s = typeof v === "string" ? v.trim().slice(0, BROADCAST_LIMITS.customLink) : "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

// Turns whatever the browser sent into safe, complete content. Missing
// fields fall back to the original email.
export function parseBroadcastContent(input: unknown): BroadcastContent {
  const d = DEFAULT_BROADCAST_CONTENT;
  if (!input || typeof input !== "object") return { ...d };
  const o = input as Record<string, unknown>;
  const link = BROADCAST_LINKS.some((l) => l.value === o.buttonLink) ? (o.buttonLink as BroadcastLink) : d.buttonLink;
  const customLink = cleanLink(o.customLink);
  const headline = text(o.headline, BROADCAST_LIMITS.headline, d.headline).trim();
  return {
    label: text(o.label, BROADCAST_LIMITS.label, d.label).trim(),
    headline: headline || d.headline,
    intro: text(o.intro, BROADCAST_LIMITS.intro, d.intro).trim(),
    message: text(o.message, BROADCAST_LIMITS.message, d.message).trim(),
    showComparison: typeof o.showComparison === "boolean" ? o.showComparison : d.showComparison,
    showIncluded: typeof o.showIncluded === "boolean" ? o.showIncluded : d.showIncluded,
    showPackages: typeof o.showPackages === "boolean" ? o.showPackages : d.showPackages,
    freeMonthTags: false, // free trial removed: never show "free" tags
    lightLook: typeof o.lightLook === "boolean" ? o.lightLook : d.lightLook,
    buttonText: text(o.buttonText, BROADCAST_LIMITS.buttonText, d.buttonText).trim(),
    // A custom link that isn't a proper web address falls back to the packages page.
    buttonLink: link === "custom" && !customLink ? "packages" : link,
    customLink,
    ps: text(o.ps, BROADCAST_LIMITS.ps, d.ps).trim(),
  };
}

export function broadcastButtonHref(c: BroadcastContent, siteUrl: string): string {
  if (c.buttonLink === "custom" && c.customLink) return c.customLink;
  if (c.buttonLink === "eligibility") return recoveryWhatsappUrl();
  const path = BROADCAST_LINKS.find((l) => l.value === c.buttonLink)?.path || "/pricing#packages";
  return `${siteUrl.replace(/\/$/, "")}${path}`;
}

// A usable first name from whatever someone typed as their name, or "".
// Left out (so the email says "Hi there" or drops the name): brand or
// platform words (people typing "MetaShield", "Instagram"…), usernames and
// handles (digits, @, _, dots), placeholders ("test", "admin", "user"),
// single letters and very long words. "ada" / "ADA" → "Ada".
const NOT_A_NAME =
  /meta\s*shield|^meta$|instagram|insta$|^ig$|facebook|^fb$|whatsapp|tiktok|admin|^test|^user|^client|^customer|^account|^support|^info$|^hello$|^hi$|^none$|^null$|^undefined$|^n\/?a$|^name$|^sir$|^ma$|^madam$|^mr$|^mrs$|^ms$|^miss$|^dr$/i;

export function firstNameOf(raw: unknown): string {
  const words = String(raw ?? "").trim().split(/\s+/).filter(Boolean);
  // Skip a title in front ("Mr John" → "John").
  const word = (words.length > 1 && /^(mr|mrs|ms|miss|dr|sir|madam)\.?$/i.test(words[0]) ? words[1] : words[0]) ?? "";
  if (/[\d@_.]/.test(word)) return ""; // a username or email, not a name
  const w = word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  if (w.length < 2 || w.length > 20) return "";
  if (!/^[\p{L}][\p{L}'’-]*$/u.test(w)) return ""; // digits, @, _, dots → a username, not a name
  if (NOT_A_NAME.test(w)) return "";
  return w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase();
}

// {name} → first name. Without a usable name, a headline that starts with
// "{name}, " just starts with the next word ("If your Instagram…"), and any
// other {name} becomes "there".
export function fillName(s: string, name: string): string {
  const first = firstNameOf(name);
  if (first) return s.replace(/\{name\}/gi, first);
  return s
    .replace(/^\s*\{name\}\s*[,:!-]?\s*(\S)/i, (_m, c: string) => c.toLocaleUpperCase())
    .replace(/^\{name\}/i, "Hi there")
    .replace(/\{name\}/gi, "there");
}
