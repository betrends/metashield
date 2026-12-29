// The activity log: what the team did, newest first. Admin only.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";

const PAGE = 50;

export async function GET(request: Request) {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const page = Math.max(0, Number(new URL(request.url).searchParams.get("page")) || 0);
  const { data, error } = await createAdminClient()
    .from("audit_log")
    .select("id, actor_email, actor_role, action, target_type, target_id, detail, created_at")
    .order("created_at", { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE);
  if (error) return NextResponse.json({ entries: [], more: false, ready: false });
  return NextResponse.json({ entries: (data ?? []).slice(0, PAGE), more: (data ?? []).length > PAGE, ready: true });
}
