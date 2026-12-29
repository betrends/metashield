// Sends a team member a fresh link to choose their password.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";
import { logActivity } from "@/lib/server/audit";
import { ensureLogin, sendStaffInvite } from "@/lib/server/staff-invite";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const { id } = await params;
  const admin = createAdminClient();
  const { data: row } = await admin.from("agents").select("*").eq("id", id).maybeSingle();
  if (!row?.email || !row.active) return NextResponse.json({ error: "not_found", message: "Turn this person on first." }, { status: 404 });
  await ensureLogin(admin, row.email, row.name);
  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const invite = await sendStaffInvite(admin, { email: row.email, name: row.name, role: row.role === "support" ? "support" : "agent" }, site);
  if (!invite.link) return NextResponse.json({ error: "failed", message: "Couldn't make a link. Please try again." }, { status: 500 });
  await logActivity(admin, role, { action: "team.invited", targetType: "team", targetId: id, detail: { email: row.email } });
  return NextResponse.json({ ok: true, inviteLink: invite.link, emailed: invite.emailed });
}
