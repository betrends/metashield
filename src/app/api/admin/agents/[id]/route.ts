// Edits or removes one team member. Turning someone off, or changing what
// they may do, takes effect on their very next click. Admin only.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";
import { cleanPermissions } from "@/lib/admin/permissions";
import { availableAgents } from "@/lib/server/agents";
import { logActivity } from "@/lib/server/audit";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const update: Record<string, string | boolean | string[] | null> = {};
  if (typeof body?.name === "string" && body.name.trim()) update.name = body.name.trim().slice(0, 100);
  if (typeof body?.phone === "string") update.phone = body.phone.trim().slice(0, 40) || null;
  if (typeof body?.active === "boolean") update.active = body.active;
  if (Array.isArray(body?.permissions)) {
    const permissions = cleanPermissions(body.permissions);
    if (!permissions.length) return NextResponse.json({ error: "invalid", message: "Tick at least one thing they can do." }, { status: 400 });
    update.permissions = permissions;
  }
  if (!Object.keys(update).length) return NextResponse.json({ error: "no_fields" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin.from("agents").update(update).eq("id", id).select("id, name").maybeSingle();
  if (error || !data) {
    console.error("Failed to update team member:", error);
    return NextResponse.json({ error: "update_failed", message: "Couldn't save. Please try again." }, { status: 500 });
  }
  await logActivity(admin, role, { action: "team.updated", targetType: "team", targetId: id, detail: { name: data.name, ...update } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const { id } = await params;
  const admin = createAdminClient();
  const { data: person } = await admin.from("agents").select("name, email").eq("id", id).maybeSingle();
  if (!person) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Hand their open cases to the other agents, or leave them unassigned.
  const { data: open } = await admin.from("cases").select("id").eq("agent_id", id).neq("stage", "Resolved");
  const others = (await availableAgents(admin)).filter((a) => a.id !== id);
  await Promise.all(
    (open ?? []).map((c, i) => {
      const next = others.length ? others[i % others.length] : null;
      return admin
        .from("cases")
        .update({ agent_id: next?.id ?? null, agent_name: next?.name ?? null, agent_phone: next?.phone ?? null, agent_email: next?.email ?? null })
        .eq("id", c.id);
    }),
  );

  const { error } = await admin.from("agents").delete().eq("id", id);
  if (error) {
    console.error("Failed to remove team member:", error);
    return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }
  await logActivity(admin, role, { action: "team.removed", targetType: "team", targetId: id, detail: { ...person, casesMoved: open?.length ?? 0 } });
  return NextResponse.json({ ok: true });
}
