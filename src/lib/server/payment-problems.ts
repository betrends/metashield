// Payment problems that are still open, worked out from the payment records
// themselves. The client dashboard shows them as a banner until they're
// fixed; the admin dashboard lists them for every client.

import type { SupabaseClient } from "@supabase/supabase-js";
import { getPlan, isPlanId } from "@/lib/portal/billing";

export type PaymentProblem = {
  id: string;
  userId: string;
  kind: "renewal_failed" | "checkout_failed" | "checkout_unfinished" | "receipt_rejected";
  title: string;
  body: string;
  action: string;
  href: string;
  at: string;
  /** Package name, for package payments. */
  plan?: string;
};

const planName = (id: unknown) => (typeof id === "string" && isPlanId(id) ? getPlan(id).name : "package");
const RECENT_MS = 14 * 24 * 60 * 60 * 1000;

/** Open problems, newest first. Pass a userId for one client. */
export async function paymentProblems(admin: SupabaseClient, userId?: string): Promise<PaymentProblem[]> {
  const since = new Date(Date.now() - RECENT_MS).toISOString();
  let billing = admin.from("paystack_billing").select("user_id, plan_id, last_failed_at").not("last_failed_at", "is", null);
  let attempts = admin
    .from("payment_attempts")
    .select("reference, user_id, plan_id, status, created_at")
    .in("status", ["failed", "abandoned"])
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  let paid = admin.from("invoices").select("user_id, created_at").eq("status", "paid").order("created_at", { ascending: false });
  let cases = admin
    .from("cases")
    .select("id, user_id, title, payment_status, balance_status, created_at")
    .or("payment_status.eq.failed,balance_status.eq.failed")
    .is("cancelled_at", null);
  if (userId) {
    billing = billing.eq("user_id", userId);
    attempts = attempts.eq("user_id", userId);
    paid = paid.eq("user_id", userId);
    cases = cases.eq("user_id", userId);
  }
  const [b, a, p, c] = await Promise.all([billing, attempts, paid, cases]);

  const lastPaid = new Map<string, number>();
  for (const row of p.data ?? []) {
    if (!lastPaid.has(row.user_id)) lastPaid.set(row.user_id, new Date(row.created_at).getTime());
  }
  const stillOpen = (uid: string, at: string) => new Date(at).getTime() > (lastPaid.get(uid) ?? 0);

  const problems: PaymentProblem[] = [];
  const renewalFailed = new Set<string>();
  for (const row of b.data ?? []) {
    if (!stillOpen(row.user_id, row.last_failed_at)) continue;
    renewalFailed.add(row.user_id);
    problems.push({
      id: `renewal:${row.user_id}`,
      userId: row.user_id,
      kind: "renewal_failed",
      title: `Your ${planName(row.plan_id)} renewal didn't go through`,
      body: "Your card was declined. Update it or pay another way to keep your accounts protected.",
      action: "Fix payment",
      href: "/portal/billing",
      at: row.last_failed_at,
      plan: planName(row.plan_id),
    });
  }
  const seen = new Set<string>();
  for (const row of a.data ?? []) {
    // Only the latest checkout counts, and not on top of a failed renewal.
    if (seen.has(row.user_id) || renewalFailed.has(row.user_id) || !stillOpen(row.user_id, row.created_at)) continue;
    seen.add(row.user_id);
    const failed = row.status === "failed";
    problems.push({
      id: `checkout:${row.reference}`,
      userId: row.user_id,
      kind: failed ? "checkout_failed" : "checkout_unfinished",
      title: failed ? `Your ${planName(row.plan_id)} payment failed` : `Your ${planName(row.plan_id)} payment isn't finished`,
      body: failed ? "Nothing was activated. Try again, or use another card." : "Your package isn't active yet. Pick up where you left off.",
      action: failed ? "Try again" : "Finish payment",
      href: `/portal/billing?plan=${row.plan_id}`,
      at: row.created_at,
      plan: planName(row.plan_id),
    });
  }
  for (const row of c.data ?? []) {
    const part = row.balance_status === "failed" ? "final balance" : "deposit";
    problems.push({
      id: `receipt:${row.id}:${part}`,
      userId: row.user_id,
      kind: "receipt_rejected",
      title: `We couldn't verify your ${part} receipt`,
      body: `Check the transfer for "${row.title}" and send us the correct receipt on WhatsApp.`,
      action: "Open case",
      href: `/portal/cases/${row.id}`,
      at: row.created_at,
    });
  }
  return problems.sort((x, y) => y.at.localeCompare(x.at));
}
