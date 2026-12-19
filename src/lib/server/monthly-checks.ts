// Works out the monthly check for every protected account (or one client's),
// from their package date and the monthly_checks rows. Shared by the client
// portal, admin and the daily job so they always agree. Server only.

import type { SupabaseClient } from "@supabase/supabase-js";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import {
  anchorDay,
  currentDueOn,
  lagosDate,
  monthlyState,
  type MonthlyCheckRow,
  type MonthlyState,
} from "@/lib/portal/monthly-checks";

const PAGE = 1000;

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message?: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message ?? "query failed");
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

type AccountRow = {
  id: string;
  user_id: string;
  handle: string;
  platform: string;
  created_at: string;
  verification: string | null;
  verified_at: string | null;
};
type SubRow = { user_id: string; plan_id: string; status: string; renews_on: string | null; created_at: string | null };

export type AccountCheck = {
  accountId: string;
  userId: string;
  handle: string;
  platform: string;
  dueOn: string; // this cycle's date (may be before protection started — see state)
  state: MonthlyState;
  row: MonthlyCheckRow | null;
};

export type MonthlyChecksResult = { ready: true; today: string; checks: AccountCheck[] } | { ready: false };

// ready:false when migration 027 hasn't been run yet.
export async function loadMonthlyChecks(
  admin: SupabaseClient,
  opts: { userId?: string; today?: string } = {},
): Promise<MonthlyChecksResult> {
  const today = opts.today ?? lagosDate();
  const { data: settings, error: settingsError } = await admin
    .from("monthly_check_settings")
    .select("started_on")
    .eq("id", 1)
    .maybeSingle();
  if (settingsError || !settings) return { ready: false };
  const startedOn = String(settings.started_on).slice(0, 10);

  const [subs, accounts] = await Promise.all([
    readAll<SubRow>((a, b) => {
      let q = admin.from("subscriptions").select("user_id, plan_id, status, renews_on, created_at").in("status", ["active", "trial"]);
      if (opts.userId) q = q.eq("user_id", opts.userId);
      return q.order("user_id").range(a, b);
    }),
    readAll<AccountRow>((a, b) => {
      let q = admin.from("accounts").select("id, user_id, handle, platform, created_at, verification, verified_at");
      if (opts.userId) q = q.eq("user_id", opts.userId);
      return q.order("id").range(a, b);
    }),
  ]);

  const now = Date.now();
  const subByUser = new Map<string, SubRow>();
  for (const s of subs) {
    // A package whose paid period has ended doesn't protect anything.
    if (s.renews_on && Date.parse(String(s.renews_on).slice(0, 10) + "T23:59:59Z") < now) continue;
    subByUser.set(s.user_id, s);
  }
  const byUser = new Map<string, AccountRow[]>();
  for (const a of accounts) {
    if (!subByUser.has(a.user_id)) continue;
    const list = byUser.get(a.user_id) ?? [];
    list.push(a);
    byUser.set(a.user_id, list);
  }

  const pending: Omit<AccountCheck, "state" | "row">[] = [];
  const meta = new Map<string, { anchor: number; protectedSince: string }>();
  for (const [userId, list] of byUser) {
    const s = subByUser.get(userId)!;
    const covered = coveredAccountIds(
      list.map((a) => ({ id: a.id, platform: a.platform, createdAt: a.created_at, verification: a.verification ?? "verified" })),
      { planId: s.plan_id, status: s.status, renewsOn: s.renews_on },
    );
    const anchor = anchorDay({ renewsOn: s.renews_on, createdAt: s.created_at });
    for (const a of list) {
      if (!covered.has(a.id)) continue;
      meta.set(a.id, { anchor, protectedSince: lagosDate(Date.parse(a.verified_at ?? a.created_at)) });
      pending.push({ accountId: a.id, userId, handle: a.handle, platform: a.platform, dueOn: currentDueOn(anchor, today) });
    }
  }

  // This cycle's rows for these accounts.
  const rowByAccount = new Map<string, MonthlyCheckRow>();
  const ids = pending.map((p) => p.accountId);
  const dueByAccount = new Map(pending.map((p) => [p.accountId, p.dueOn]));
  const oldestDue = pending.reduce((min, p) => (p.dueOn < min ? p.dueOn : min), today);
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const rows = await readAll<MonthlyCheckRow & { account_id: string }>((a, b) =>
      admin
        .from("monthly_checks")
        .select("id, account_id, due_on, answers, submitted_at, team_status, team_note, notified_at, reminded_at")
        .in("account_id", chunk)
        .gte("due_on", oldestDue)
        .order("id")
        .range(a, b),
    );
    for (const r of rows) {
      if (String(r.due_on).slice(0, 10) === dueByAccount.get(r.account_id)) rowByAccount.set(r.account_id, { ...r, due_on: String(r.due_on).slice(0, 10) });
    }
  }

  const checks: AccountCheck[] = pending.map((p) => {
    const m = meta.get(p.accountId)!;
    const row = rowByAccount.get(p.accountId) ?? null;
    return {
      ...p,
      row,
      state: monthlyState({ anchor: m.anchor, today, protectedSince: m.protectedSince, startedOn, row }),
    };
  });
  return { ready: true, today, checks };
}
