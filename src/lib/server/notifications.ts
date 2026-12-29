// Notifications in the client dashboard (table notifications, migration
// 029). Best-effort: a missing table never stops a payment or a case.

import type { SupabaseClient } from "@supabase/supabase-js";

export type Severity = "info" | "success" | "warning" | "critical";

export async function notifyClient(
  admin: SupabaseClient,
  n: { userId: string; kind: string; severity?: Severity; title: string; body?: string; href?: string; dedupeKey?: string },
): Promise<void> {
  const { error } = await admin.from("notifications").insert({
    user_id: n.userId,
    kind: n.kind,
    severity: n.severity ?? "info",
    title: n.title,
    body: n.body ?? null,
    href: n.href ?? null,
    dedupe_key: n.dedupeKey ?? null,
  });
  // 23505 = already sent, which is what the key is for.
  if (error && error.code !== "23505") console.error("[notifications] not saved:", n.kind, error.message);
}

/** Marks earlier problems as dealt with, e.g. once a payment goes through. */
export async function resolveNotifications(admin: SupabaseClient, userId: string, kind: string) {
  const now = new Date().toISOString();
  await admin.from("notifications").update({ resolved_at: now, read_at: now }).eq("user_id", userId).eq("kind", kind).is("resolved_at", null);
}
