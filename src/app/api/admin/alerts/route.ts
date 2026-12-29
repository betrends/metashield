// What's waiting for the signed-in staff member, limited to what they may
// see. Feeds the admin bell and the counts in the menu.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { can, denied, getAdminRole } from "@/lib/admin/auth";
import { paymentProblems } from "@/lib/server/payment-problems";

export const dynamic = "force-dynamic";

export async function GET() {
  const role = await getAdminRole();
  if (!role || role.mfa.setupRequired) return denied();
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const mine =
    role.type === "agent" ? ((await db.from("cases").select("id").eq("agent_id", role.agentId)).data ?? []).map((c) => c.id as string) : null;
  const none = Promise.resolve({ count: 0 as number | null });

  const messages = db.from("messages").select("id", head).eq("from_role", "client").is("read_at", null);
  const documents = db.from("documents").select("id", head).eq("review_status", "submitted").not("case_id", "is", null);
  const isAdmin = role.type === "admin";

  const [m, d, t, r, b, x, u, a, problems] = await Promise.all([
    can(role, "messages.reply") ? (mine ? messages.in("case_id", mine) : messages) : none,
    can(role, "documents.view") ? (mine ? documents.in("case_id", mine) : documents) : none,
    can(role, "tickets.manage") ? db.from("contact_submissions").select("id", head).eq("status", "open") : none,
    isAdmin ? db.from("cases").select("id", head).eq("payment_status", "pending_review").is("cancelled_at", null) : none,
    isAdmin ? db.from("cases").select("id", head).eq("balance_status", "pending_review").is("cancelled_at", null) : none,
    isAdmin ? db.from("cases").select("id", head).not("cancellation_requested_at", "is", null).is("cancelled_at", null) : none,
    isAdmin ? db.from("cases").select("id", head).is("agent_id", null).neq("stage", "Resolved").is("cancelled_at", null) : none,
    can(role, "protection.manage") ? db.from("accounts").select("id", head).eq("verification", "pending") : none,
    isAdmin ? paymentProblems(db) : Promise.resolve([]),
  ]);
  const failed = problems.filter((p) => p.kind === "renewal_failed" || p.kind === "checkout_failed").length;

  const items = [
    { id: "failed", label: "Failed payments", count: failed, href: "/admin/payments#problems", urgent: true },
    { id: "receipts", label: "Receipts to verify", count: (r.count ?? 0) + (b.count ?? 0), href: "/admin/payments", urgent: true },
    { id: "messages", label: "Unread client messages", count: m.count ?? 0, href: "/admin/messages", urgent: true },
    { id: "tickets", label: "Open support tickets", count: t.count ?? 0, href: "/admin/support", urgent: false },
    { id: "documents", label: "Documents to review", count: d.count ?? 0, href: "/admin/documents", urgent: false },
    { id: "accounts", label: "Accounts to verify", count: a.count ?? 0, href: "/admin/protected", urgent: false },
    { id: "unassigned", label: "Cases without an agent", count: u.count ?? 0, href: "/admin/cases", urgent: false },
    { id: "cancellations", label: "Cancellation requests", count: x.count ?? 0, href: "/admin/cases", urgent: false },
  ].filter((i) => i.count > 0);
  return NextResponse.json({ items, total: items.reduce((n, i) => n + i.count, 0) });
}
