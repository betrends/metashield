// The team: agents (work on their own cases) and support users (see only
// the areas ticked for them). Admin only.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";
import { cleanPermissions } from "@/lib/admin/permissions";
import { logActivity } from "@/lib/server/audit";
import { ensureLogin, sendStaffInvite } from "@/lib/server/staff-invite";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const admin = createAdminClient();
  const [{ data: agents, error }, { data: cases }] = await Promise.all([
    admin.from("agents").select("*").order("created_at", { ascending: true }),
    admin.from("cases").select("agent_id, stage").not("agent_id", "is", null),
  ]);
  if (error) {
    console.error("Failed to list the team:", error);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }
  return NextResponse.json({
    agents: (agents ?? []).map((a) => {
      const own = (cases ?? []).filter((c) => c.agent_id === a.id);
      const resolved = own.filter((c) => c.stage === "Resolved").length;
      return {
        id: a.id,
        name: a.name,
        email: a.email,
        phone: a.phone,
        active: a.active,
        role: a.role === "support" ? "support" : "agent",
        permissions: cleanPermissions(a.permissions),
        createdAt: a.created_at,
        resolvedCount: resolved,
        inProgressCount: own.length - resolved,
        totalCount: own.length,
        successRate: own.length ? Math.round((resolved / own.length) * 100) : 0,
      };
    }),
  });
}

export async function POST(request: Request) {
  const role = await requireStaff("admin");
  if (!role) return denied();

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim().slice(0, 40) : "";
  const kind = body?.role === "support" ? "support" : "agent";
  const permissions = kind === "support" ? cleanPermissions(body?.permissions) : [];
  if (!name || !EMAIL_RE.test(email)) return NextResponse.json({ error: "invalid", message: "Enter a name and a valid email." }, { status: 400 });
  if (kind === "support" && !permissions.length) {
    return NextResponse.json({ error: "invalid", message: "Tick at least one thing they can do." }, { status: 400 });
  }
  if (email === process.env.ADMIN_EMAIL?.toLowerCase()) {
    return NextResponse.json({ error: "invalid", message: "That's the admin's own email." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: rows } = await admin.from("agents").select("email");
  if ((rows ?? []).some((r) => String(r.email ?? "").toLowerCase() === email)) {
    return NextResponse.json({ error: "exists", message: "Someone on the team already uses that email." }, { status: 409 });
  }

  // Agents keep working before migration 029; support users need it.
  const { data: created, error } = await admin
    .from("agents")
    .insert({ name, email, phone: phone || null, ...(kind === "support" ? { role: kind, permissions } : {}) })
    .select("id")
    .single();
  if (error || !created) {
    console.error("Failed to add team member:", error);
    const message = /column|schema cache/i.test(error?.message ?? "")
      ? "Run database update 029 in Supabase first, then try again."
      : "Couldn't add them. Please try again.";
    return NextResponse.json({ error: "insert_failed", message }, { status: 500 });
  }

  const login = await ensureLogin(admin, email, name);
  if (login === "failed") {
    await admin.from("agents").delete().eq("id", created.id);
    return NextResponse.json({ error: "auth_failed", message: "Couldn't create their login. Please try again." }, { status: 500 });
  }
  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  // Someone who already has a MetaShield login keeps their own password.
  const invite = login === "created" ? await sendStaffInvite(admin, { email, name, role: kind }, site) : { link: null, emailed: false };
  await logActivity(admin, role, { action: "team.added", targetType: "team", targetId: created.id, detail: { name, email, role: kind, permissions } });
  return NextResponse.json({ ok: true, id: created.id, login, inviteLink: invite.link, emailed: invite.emailed });
}
