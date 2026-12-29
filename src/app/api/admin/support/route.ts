// Lists every contact_submissions row — contact form messages, Health
// Check / Recovery Eligibility submissions, and payment-receipt
// notifications — as the admin's support-ticket queue. Gated to
// ADMIN_EMAIL.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";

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

  return NextResponse.json({ tickets: data ?? [] });
}
