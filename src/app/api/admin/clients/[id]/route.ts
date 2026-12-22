// Full detail for one client: profile, accounts, cases, subscription and
// package history.
// Gated to ADMIN_EMAIL.

import { NextResponse } from "next/server";
import { PAYMENT_COLUMNS, pickPaymentRecord } from "@/lib/portal/payments";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!user || !adminEmail || user.email !== adminEmail) {
    return NextResponse.json({ error: "not_authorized" }, { status: 403 });
  }

  const admin = createAdminClient();

  const [{ data: authUser }, { data: accounts }, { data: cases }, { data: subscription }, { data: packagePayments }] =
    await Promise.all([
      admin.auth.admin.getUserById(id),
      admin
        .from("accounts")
        .select("id, handle, platform, health, level, protection_active, created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: false }),
      admin
        .from("cases")
        .select(`id, title, platform, stage, agent_name, created_at, ${PAYMENT_COLUMNS}`)
        .eq("user_id", id)
        .order("created_at", { ascending: false }),
      admin
        .from("subscriptions")
        .select("plan_id, status, renews_on")
        .eq("user_id", id)
        .in("status", ["active", "trial"]) // trial = free first month
        .maybeSingle(),
      // Package history: every time a package was paid for or switched on.
      admin
        .from("invoices")
        .select("id, created_at, amount_kobo, status, recorded_by, note, paystack_reference, korapay_reference")
        .eq("user_id", id)
        .not("subscription_id", "is", null)
        .order("created_at", { ascending: false }),
    ]);

  if (!authUser?.user) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    client: {
      id,
      name: (authUser.user.user_metadata?.full_name as string | undefined) || null,
      email: authUser.user.email || null,
      phone: (authUser.user.user_metadata?.phone as string | undefined) || null,
      joinedAt: authUser.user.created_at,
    },
    accounts: (accounts ?? []).map((a) => ({
      id: a.id,
      handle: a.handle,
      platform: a.platform,
      health: a.health,
      level: a.level,
      protectionActive: a.protection_active,
      createdAt: a.created_at,
    })),
    cases: (cases ?? []).map((c) => ({
      id: c.id,
      title: c.title,
      platform: c.platform,
      stage: c.stage,
      paymentStatus: c.payment_status,
      payment: pickPaymentRecord(c as Record<string, unknown>),
      feeAmountKobo: c.fee_amount_kobo,
      agentName: c.agent_name,
      createdAt: c.created_at,
    })),
    subscription: subscription
      ? { planId: subscription.plan_id, status: subscription.status, renewsOn: subscription.renews_on }
      : null,
    packageHistory: (packagePayments ?? []).map((p) => ({
      id: p.id as string,
      at: p.created_at as string,
      amountKobo: Number(p.amount_kobo ?? 0),
      status: p.status as string,
      // How it happened: a card payment (with its reference) or an admin
      // switching the package on by hand (with who did it and their note).
      // Checkout references are all saved in paystack_reference: "msp-" ones
      // are Paystack, the older "ms-" ones are Korapay.
      method:
        p.korapay_reference || (p.paystack_reference && !String(p.paystack_reference).startsWith("msp-"))
          ? "korapay"
          : p.paystack_reference
            ? "paystack"
            : p.recorded_by
              ? "admin"
              : "unknown",
      reference: ((p.paystack_reference ?? p.korapay_reference) as string | null) ?? null,
      recordedBy: (p.recorded_by as string | null) ?? null,
      note: (p.note as string | null) ?? null,
    })),
  });
}
