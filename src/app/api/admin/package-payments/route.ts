// Transaction history of package (subscription) payments for Admin →
// Payments: every time a package was paid for by card or switched on by
// an admin, newest first, with the client and how it happened. Admin only.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getAdminRole } from "@/lib/admin/auth";

const PAGE = 1000;

type InvoiceRow = {
  id: string;
  user_id: string;
  created_at: string;
  amount_kobo: number | null;
  status: string;
  recorded_by: string | null;
  note: string | null;
  paystack_reference: string | null;
  korapay_reference: string | null;
  subscriptions: { plan_id: string } | { plan_id: string }[] | null;
};

export async function GET() {
  const role = await getAdminRole();
  if (!role || role.type !== "admin") return NextResponse.json({ error: "not_authorized" }, { status: 403 });

  const admin = createAdminClient();
  const rows: InvoiceRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("invoices")
      .select("id, user_id, created_at, amount_kobo, status, recorded_by, note, paystack_reference, korapay_reference, subscriptions(plan_id)")
      .not("subscription_id", "is", null)
      .order("created_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("[package-payments] query failed:", error);
      return NextResponse.json({ error: "query_failed" }, { status: 500 });
    }
    rows.push(...((data ?? []) as InvoiceRow[]));
    if (!data || data.length < PAGE) break;
  }

  // Client names and emails.
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const people = new Map<string, { name: string | null; email: string | null }>();
  for (let i = 0; i < userIds.length; i += 200) {
    const { data } = await admin.from("profiles").select("id, full_name, email").in("id", userIds.slice(i, i + 200));
    for (const p of data ?? []) people.set(p.id as string, { name: (p.full_name as string | null) ?? null, email: (p.email as string | null) ?? null });
  }

  return NextResponse.json({
    payments: rows.map((r) => {
      const sub = Array.isArray(r.subscriptions) ? r.subscriptions[0] : r.subscriptions;
      const person = people.get(r.user_id);
      return {
        id: r.id,
        at: r.created_at,
        userId: r.user_id,
        clientName: person?.name ?? null,
        clientEmail: person?.email ?? null,
        planId: sub?.plan_id ?? null,
        amountKobo: Number(r.amount_kobo ?? 0),
        status: r.status,
        // Online checkout references are all saved in paystack_reference; "msp-"
        // ones are Paystack, the older "ms-" ones are Korapay.
        method: r.korapay_reference || (r.paystack_reference && !r.paystack_reference.startsWith("msp-"))
          ? "korapay"
          : r.paystack_reference
            ? "paystack"
            : r.recorded_by
              ? "admin"
              : "unknown",
        reference: r.paystack_reference ?? r.korapay_reference ?? null,
        recordedBy: r.recorded_by,
        note: r.note,
      };
    }),
  });
}
