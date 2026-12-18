// Card checkouts that were started (table payment_attempts, migration 026),
// so a client whose payment fails or is left unfinished gets one email with
// a "Try again" button. Everything here is best-effort: if the table isn't
// there yet, payments carry on as normal.

import type { SupabaseClient } from "@supabase/supabase-js";
import { getPlan, isPlanId, usdOf } from "@/lib/portal/billing";
import { paymentNotCompletedEmail } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";
import { contact } from "@/lib/site-config";

export async function recordPaymentAttempt(
  admin: SupabaseClient,
  a: { reference: string; userId: string; planId: string; amountKobo: number },
) {
  const { error } = await admin
    .from("payment_attempts")
    .insert({ reference: a.reference, user_id: a.userId, plan_id: a.planId, amount_kobo: a.amountKobo });
  if (error) console.error("[payments] couldn't record checkout (continuing):", error.message);
}

export async function markPaymentAttempt(admin: SupabaseClient, reference: string, status: "paid" | "failed" | "abandoned") {
  await admin.from("payment_attempts").update({ status }).eq("reference", reference);
}

// Sends the "payment didn't go through / wasn't finished" email once per
// checkout. Skipped if the client has paid since (any paid invoice after
// the attempt). Returns true if an email went out.
export async function notifyPaymentNotCompleted(
  admin: SupabaseClient,
  reference: string,
  kind: "failed" | "abandoned",
  siteUrl: string,
): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return false;

  // Claim the email: only one sender ever gets the row back.
  const { data: claimed, error } = await admin
    .from("payment_attempts")
    .update({ notified_at: new Date().toISOString(), status: kind })
    .eq("reference", reference)
    .is("notified_at", null)
    .neq("status", "paid")
    .select("reference, user_id, plan_id, created_at")
    .maybeSingle();
  if (error || !claimed) return false;

  // Paid since (a retry that worked)? Then no email.
  const { data: paidSince } = await admin
    .from("invoices")
    .select("id")
    .eq("user_id", claimed.user_id)
    .eq("status", "paid")
    .gte("created_at", claimed.created_at)
    .limit(1);
  if (paidSince && paidSince.length) return false;

  const { data: owner } = await admin.auth.admin.getUserById(claimed.user_id as string);
  const to = owner?.user?.email;
  if (!to || !isPlanId(claimed.plan_id)) return false;
  const plan = getPlan(claimed.plan_id);
  const suffix = plan.period === "lifetime" ? " one-time" : plan.priceSuffix ?? "";
  try {
    const { Resend } = await import("resend");
    await new Resend(resendKey).emails.send({
      from: senderFrom(),
      to,
      subject: kind === "failed" ? `Your ${plan.name} payment didn't go through` : `You didn't finish your ${plan.name} payment`,
      html: paymentNotCompletedEmail({
        name: (owner.user?.user_metadata?.full_name as string | undefined) || "",
        planName: plan.name,
        price: `${plan.price}${suffix} (≈ ${usdOf(plan.priceKobo)})`,
        kind,
        retryUrl: `${siteUrl}/portal/billing?plan=${plan.id}`,
        whatsappUrl: `${contact.inquiriesWhatsapp}?text=${encodeURIComponent(`Hello MetaShield, my payment for ${plan.name} isn't going through.`)}`,
      }),
    });
    return true;
  } catch (e) {
    console.error("[payments] not-completed email failed:", e);
    return false;
  }
}
