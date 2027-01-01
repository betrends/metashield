// Central place for brand name + navigation so the placeholder brand
// (and any nav changes) only need to be edited in one file.
//
// TODO before launch: replace `brandName` with the real, registered
// business name once it's finalized.

export const brandName = "MetaShield";
export const brandTagline = "Protection and recovery for social accounts";

export const contact = {
  email: "bethetrendsng@gmail.com",
  phone: "+234 707 765 3808",
  // The one official number, for calls and WhatsApp (set by MetaShield 2027-01-01).
  whatsapp: "https://wa.me/2347077653808",
  whatsappDisplay: "+234 707 765 3808",
  // WhatsApp for inquiries, shown at the bottom of every email.
  inquiriesWhatsapp: "https://wa.me/2347077653808",
  inquiriesWhatsappDisplay: "0707 765 3808",
  // WhatsApp for "Contact support" in the client portal (sidebar + dashboard).
  supportWhatsapp: "https://wa.me/2347077653808",
  supportWhatsappDisplay: "0707 765 3808",
  instagram: "https://instagram.com/metashield",
  address: "Lagos, Nigeria",
};

/** Opens a chat with a real person on WhatsApp, with `message` typed in. */
export function whatsappLink(message: string): string {
  return `${contact.inquiriesWhatsapp}?text=${encodeURIComponent(message)}`;
}

// Where every "Start recovery" button goes: a short form that saves the case
// and then opens WhatsApp with the person's details and case reference.
export const RECOVERY_PATH = "/recovery-eligibility";

// Pages that pull in a lot of code (sign-in, portal, questionnaires) aren't
// loaded ahead of time from public pages.
export function isHeavyRoute(href: string): boolean {
  return /^\/(portal|admin|check-my-account|recovery-eligibility)/.test(href);
}

// Straight to WhatsApp without a case, for places where a form can't be
// used. `what` goes into the message, e.g. "my Instagram account".
export function recoveryWhatsappUrl(what = "my account"): string {
  return `${contact.inquiriesWhatsapp}?text=${encodeURIComponent(`Hello MetaShield, I need help recovering ${what}.`)}`;
}

export type NavLink = {
  label: string;
  href: string;
  description?: string;
};

// Security audit booking: opens WhatsApp with the request filled in.
export const securityAuditWhatsappUrl = `${contact.inquiriesWhatsapp}?text=${encodeURIComponent(
  "Hello MetaShield, I'd like to book a social media account security audit.",
)}`;

export const servicesNav: NavLink[] = [
  {
    label: "Account Recovery",
    href: "/account-recovery",
    description: "Disabled, suspended, restricted or hacked accounts.",
  },
  {
    label: "Account Protection",
    href: "/account-protection",
    description: "Health checks, risk scoring and ongoing monitoring.",
  },
  {
    label: "Business & Ad Accounts",
    href: "/business-ads",
    description: "Meta Business Manager and advertising account issues.",
  },
];

export const primaryNav: NavLink[] = [
  { label: "How It Works", href: "/how-it-works" },
  { label: "Case Studies", href: "/case-studies" },
  { label: "Resources", href: "/resources" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNav = {
  services: servicesNav,
  company: [
    { label: "About", href: "/about" },
    { label: "Case Studies", href: "/case-studies" },
    { label: "Reviews", href: "/reviews" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Resources", href: "/resources" },
    { label: "Contact", href: "/contact" },
  ],
  tools: [
    { label: "Check My Account", href: "/check-my-account" },
    { label: "Start recovery", href: RECOVERY_PATH },
    { label: "Book a security audit", href: "/#security-audit" },
    { label: "Client Portal", href: "/portal" },
    { label: "Pricing", href: "/pricing" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
};
