// Admin: review a submitted monthly check.
//   POST { action: "confirm" }               → still live, all good (Passed)
//   POST { action: "issue", note: "…" }      → found a problem (Needs attention;
//                                              the note is shown to the client)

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
  if (action !== "confirm" && action !== "issue") return NextResponse.json({ error: "bad_action" }, { status: 400 });
  if (action === "issue" && !note) return NextResponse.json({ error: "Say what the problem is (the client sees this)." }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("monthly_checks")
    .update({
      team_status: action === "confirm" ? "confirmed" : "issue",
      team_note: action === "issue" ? note : note || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: role.userId,
    })
    .eq("id", id)
    .not("submitted_at", "is", null)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[admin monthly-checks] review failed:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
