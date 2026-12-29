// Activity log (table audit_log, migration 029): who did what, shown under
// Admin → Activity. Never blocks the action itself.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminRole } from "@/lib/admin/auth";

export async function logActivity(
  admin: SupabaseClient,
  role: Pick<AdminRole, "userId" | "email" | "type">,
  entry: { action: string; targetType?: string; targetId?: string; detail?: Record<string, unknown> },
) {
  const { error } = await admin.from("audit_log").insert({
    actor_id: role.userId,
    actor_email: role.email,
    actor_role: role.type,
    action: entry.action,
    target_type: entry.targetType ?? null,
    target_id: entry.targetId ?? null,
    detail: entry.detail ?? null,
  });
  if (error) console.error("[activity] not logged:", entry.action, error.message);
}
