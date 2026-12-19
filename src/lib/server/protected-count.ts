// How many accounts MetaShield is protecting right now: accounts the team
// has checked are live, covered by an active package (the same rule as the
// client portal and Admin → Protected accounts). Only the number leaves the
// server — never handles or who owns them.

import type { SupabaseClient } from "@supabase/supabase-js";
import { coveredAccountIds } from "@/lib/portal/account-limits";

const PAGE = 1000;

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(`protected count query failed: ${JSON.stringify(error)}`);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

type AccountRow = { id: string; user_id: string; platform: string; created_at: string; verification: string | null };
type SubRow = { user_id: string; plan_id: string; status: string; renews_on: string | null };

export async function countProtectedAccounts(admin: SupabaseClient): Promise<number> {
  const [accounts, subs] = await Promise.all([
    readAll<AccountRow>((a, b) => admin.from("accounts").select("id, user_id, platform, created_at, verification").order("id").range(a, b)),
    readAll<SubRow>((a, b) => admin.from("subscriptions").select("user_id, plan_id, status, renews_on").order("user_id").range(a, b)),
  ]);
  const subByUser = new Map(subs.map((s) => [s.user_id, s]));
  const byUser = new Map<string, AccountRow[]>();
  for (const a of accounts) {
    const list = byUser.get(a.user_id) ?? [];
    list.push(a);
    byUser.set(a.user_id, list);
  }
  let total = 0;
  for (const [userId, list] of byUser) {
    const s = subByUser.get(userId);
    if (!s) continue;
    total += coveredAccountIds(
      list.map((a) => ({ id: a.id, platform: a.platform, createdAt: a.created_at, verification: a.verification ?? "verified" })),
      { planId: s.plan_id, status: s.status, renewsOn: s.renews_on },
    ).size;
  }
  return total;
}
