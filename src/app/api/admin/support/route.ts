// Lists every contact_submissions row — contact form messages, Health
// Check / Recovery Eligibility submissions, and payment-receipt
// notifications — as the admin's support-ticket queue. Gated to
// ADMIN_EMAIL.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { screenshotLinks } from "@/lib/server/screenshots";
import { can, denied, requireStaff } from "@/lib/admin/auth";

export async function GET() {
  const role = await requireStaff("tickets.manage");
  if (!role) return denied();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("contact_submissions")
    .select("id, source, name, email, phone, message, status, metadata, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to list support tickets:", error);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  // Newer requests store a private path; older ones a link under another name.
  const rows = data ?? [];
  const links = can(role, "documents.view")
    ? await screenshotLinks(admin, rows.map((r) => r.metadata?.screenshot ?? r.metadata?.screenshotUrl))
    : [];
  return NextResponse.json({ tickets: rows.map((r, i) => ({ ...r, screenshotUrl: links[i] ?? null })) });
}
