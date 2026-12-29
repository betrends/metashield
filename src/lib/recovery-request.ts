// What the "Start recovery" form asks, and the WhatsApp message it writes.
// Shared by the form and the server.

export const RECOVERY_PLATFORMS = ["Instagram", "Facebook", "Meta Business / Ads", "TikTok", "Other"] as const;

export const RECOVERY_PROBLEMS = [
  { id: "hacked", label: "Hacked", help: "Someone else got in or changed my details" },
  { id: "suspended", label: "Suspended", help: "I'm asked to verify or appeal" },
  { id: "disabled", label: "Disabled", help: "It says my account was disabled" },
  { id: "locked", label: "Can't log in", help: "Lost my password, email or phone" },
  { id: "restricted", label: "Restricted", help: "Ads or features are switched off" },
  { id: "impersonation", label: "Impersonated", help: "Someone is pretending to be me" },
] as const;

/** Accepts @name, name, or a pasted profile link. */
export function cleanUsername(value: string): string {
  const link = value.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram|facebook|tiktok|threads)\.\w+\/@?([^/?#\s]+)/i);
  const name = (link ? link[1] : value).trim().replace(/^@+/, "");
  return /^[\w.-]+$/.test(name) ? `@${name}` : name;
}

export function recoveryMessage(r: {
  reference?: string;
  name: string;
  platform: string;
  username: string;
  problem: string;
  followers?: string;
  email?: string;
}): string {
  return [
    "Hello MetaShield, I need help recovering my account.",
    "",
    r.reference ? `Case: #${r.reference}` : null,
    `Name: ${r.name}`,
    `Platform: ${r.platform}`,
    `Username: ${r.username}`,
    `Problem: ${r.problem}`,
    r.followers ? `Followers: ${r.followers.replace(/ followers$/, "")}` : null,
    r.email ? `Email: ${r.email}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
