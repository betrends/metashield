// The client's phone number for the Call button on the staff Messages
// screen. Same access rule as the conversation itself: the admin for any
// client, an agent only for clients on their own cases. The
// lookup itself is in lib/server/client-phone.ts.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { findClientPhone } from "@/lib/server/client-phone";
import { canAccessCase, canAccessClient, requireStaff } from "@/lib/admin/auth";

export async function GET(request: Request) {
  const role = await requireStaff("messages.reply");
  if (!role) return NextResponse.json({ error: "not_authorized" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const caseId = searchParams.get("caseId");
  if (!userId) return NextResponse.json({ error: "missing_user_id" }, { status: 400 });

  const allowed = caseId ? await canAccessCase(role, caseId) : await canAccessClient(role, userId);
  if (!allowed) return NextResponse.json({ error: "not_authorized" }, { status: 403 });

  const admin = createAdminClient();
  if (caseId) {
    // The case must belong to this client (no mixing threads).
    const { data: c } = await admin.from("cases").select("user_id").eq("id", caseId).maybeSingle();
    if (!c || c.user_id !== userId) return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json(await findClientPhone(admin, userId, caseId));
}
