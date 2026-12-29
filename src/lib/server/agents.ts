// Agents who can be given a case: active, not support staff, and not the
// sample people from the first database setup.

import type { SupabaseClient } from "@supabase/supabase-js";

export type CaseAgent = { id: string; name: string; phone: string | null; email: string | null };

export async function availableAgents(admin: SupabaseClient): Promise<CaseAgent[]> {
  // "*" keeps this working before migration 029 adds the role column.
  const { data } = await admin.from("agents").select("*").eq("active", true);
  return (data ?? [])
    .filter((a) => a.role !== "support" && !String(a.email ?? "").endsWith("@example.com"))
    .map((a) => ({ id: a.id, name: a.name, phone: a.phone ?? null, email: a.email ?? null }));
}

export async function pickAgent(admin: SupabaseClient): Promise<CaseAgent | null> {
  const list = await availableAgents(admin);
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}
