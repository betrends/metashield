// Admin: mark a team check booking done or missed.
//   POST { action: "done" | "missed", note? }

import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const role = await getAdminRole();
  if (!role || role.type !== "admin") return NextResponse.json({ error: "not_authorized" }, { status: 403 });
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as { action?: unknown; note?: unknown } | null;
  const action = body?.action;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (action !== "done" && action !== "missed") return NextResponse.json({ error: "bad_action" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("team_check_bookings")
    .update({
      status: action,
      team_note: note || null,
      done_at: action === "done" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[admin team-check] update failed:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
