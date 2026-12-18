// What a client sees for each account they've added:
//   Checking    — added; the team is checking it's live on Instagram/Facebook
//   Not active  — the team found it deactivated, disabled or not found
//   Protected   — live and covered by their package
//   Not covered — live, but beyond what their package covers
export type AccountStatus = { key: "checking" | "not_active" | "protected" | "not_covered"; label: string; cls: string; hint: string | null };

export function accountStatus(
  account: { verification?: string | null; verificationNote?: string | null },
  covered: boolean,
): AccountStatus {
  if (account.verification === "pending") {
    return {
      key: "checking",
      label: "Checking",
      cls: "bg-brand-50 text-brand-700 ring-brand-200",
      hint: "We're checking this account is active. It's protected as soon as we confirm, usually within a day.",
    };
  }
  if (account.verification === "rejected") {
    return {
      key: "not_active",
      label: "Not active",
      cls: "bg-risk-high-bg text-risk-high ring-risk-high/30",
      hint: `We couldn't find this account active${account.verificationNote ? ` (${account.verificationNote.toLowerCase()})` : ""}, so it isn't covered. If it's been disabled or taken over, message us on WhatsApp for a one-off recovery.`,
    };
  }
  return covered
    ? { key: "protected", label: "Protected", cls: "bg-risk-low-bg text-risk-low ring-risk-low/30", hint: null }
    : {
        key: "not_covered",
        label: "Not covered",
        cls: "bg-risk-medium-bg text-risk-medium ring-risk-medium/30",
        hint: "Your package doesn't cover this account. Upgrade to protect it.",
      };
}
