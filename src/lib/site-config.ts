// Central place for brand name + navigation so the placeholder brand
// (and any nav changes) only need to be edited in one file.
//
// TODO before launch: replace `brandName` with the real, registered
// business name once it's finalized.

export const brandName = "MetaShield";
export const brandTagline = "Account Recovery Services & Advanced Protection";

export const contact = {
  email: "bethetrendsng@gmail.com",
  phone: "+234 911 021 4417",
  // Official WhatsApp support number (confirmed by MetaShield 2026-10-25).
  whatsapp: "https://wa.me/2348161914010",
  whatsappDisplay: "+234 816 191 4010",
  // WhatsApp for inquiries, shown at the bottom of every email.
  inquiriesWhatsapp: "https://wa.me/2348161914010",
  inquiriesWhatsappDisplay: "0816 191 4010",
  // WhatsApp for "Contact support" in the client portal (sidebar + dashboard).
  supportWhatsapp: "https://wa.me/2347077653808",
  supportWhatsappDisplay: "0707 765 3808",
  instagram: "https://instagram.com/metashield",
  address: "Lagos, Nigeria",
};

// Account recovery is handled on WhatsApp (0816 191 4010) — the website no
// longer takes recovery cases. `what` goes into the pre-filled message,
// e.g. "my Instagram account".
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
    description: "Disabled, suspended, restricted or hacked accounts — handled on WhatsApp.",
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
  { label: "Security Audit", href: "/#security-audit" },
  { label: "Resources", href: "/resources" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNav = {
  services: servicesNav,
  company: [
    { label: "About", href: "/about" },
    { label: "Security Audit", href: "/#security-audit" },
    { label: "Reviews", href: "/reviews" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Resources", href: "/resources" },
    { label: "Contact", href: "/contact" },
  ],
  tools: [
    { label: "Check My Account", href: "/check-my-account" },
    { label: "Start recovery", href: recoveryWhatsappUrl() },
    { label: "Client Portal", href: "/portal" },
    { label: "Pricing", href: "/pricing" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
};
