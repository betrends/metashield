// Every account clients have added, with who owns it, whether the team has
// checked it's live (verification), and whether their package covers it (same rule as the client portal: the oldest accounts of
// each kind, up to the package's limit). Admin only.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { getPlan, isPlanId } from "@/lib/portal/billing";
import { profileUrl } from "@/lib/portal/profile-links";

type AccountRow = { id: string; user_id: string; handle: string; platform: string; health: number; level: string; created_at: string; verification?: string | null; verification_note?: string | null };
type SubRow = { id: string; user_id: string; plan_id: string; status: string; renews_on: string | null; created_at: string };

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!user || !adminEmail || user.email !== adminEmail) {
    return NextResponse.json({ error: "not_authorized" }, { status: 403 });
  }

  const admin = createAdminClient();
  const [{ data: accounts, error }, { data: subs }, { data: profiles }] = await Promise.all([
    admin.from("accounts").select("*").order("created_at", { ascending: false }),
    admin.from("subscriptions").select("id, user_id, plan_id, status, renews_on, created_at"),
    admin.from("profiles").select("id, full_name, email"),
  ]);
  if (error) {
    console.error("Failed to list accounts:", error);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  // One package per client; if there are several records, the live one wins.
  const isLive = (s: SubRow) => (s.status === "active" || s.status === "trial") && (!s.renews_on || new Date(s.renews_on).getTime() >= Date.now());
  const subByUser = new Map<string, SubRow>();
  for (const s of (subs ?? []) as SubRow[]) {
    const prev = subByUser.get(s.user_id);
    if (!prev || (isLive(s) && !isLive(prev))) subByUser.set(s.user_id, s);
  }
  const profileById = new Map((profiles ?? []).map((p) => [p.id as string, p as { id: string; full_name: string | null; email: string }]));

  const byUser = new Map<string, AccountRow[]>();
  for (const a of (accounts ?? []) as AccountRow[]) {
    const list = byUser.get(a.user_id) ?? [];
    list.push(a);
    byUser.set(a.user_id, list);
  }

  const now = Date.now();
  const rows = [];
  for (const [userId, list] of byUser) {
    const s = subByUser.get(userId);
    const sub = s ? { planId: s.plan_id, status: s.status, renewsOn: s.renews_on } : null;
    const active = !!s && (s.status === "active" || s.status === "trial") && (!s.renews_on || new Date(s.renews_on).getTime() >= now);
    const covered = coveredAccountIds(
      list.map((a) => ({ id: a.id, platform: a.platform, createdAt: a.created_at, verification: a.verification ?? "verified" })),
      sub,
    );
    const profile = profileById.get(userId);
    for (const a of list) {
      rows.push({
        id: a.id,
        handle: a.handle,
        platform: a.platform,
        url: profileUrl(a.platform, a.handle),
        health: a.health,
        addedAt: a.created_at,
        // waiting = added, the team hasn't checked it yet; rejected = not active.
        status:
          a.verification === "pending"
            ? "waiting"
            : a.verification === "rejected"
              ? "rejected"
              : covered.has(a.id)
                ? "protected"
                : active
                  ? "not_covered"
                  : "no_package",
        note: a.verification_note ?? null,
        packageName: active && s && isPlanId(s.plan_id) ? getPlan(s.plan_id).name : null,
        trial: !!s && s.status === "trial",
        renewsOn: active ? s?.renews_on ?? null : null,
        client: { id: userId, name: profile?.full_name || null, email: profile?.email || null },
      });
    }
  }
  rows.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());

  // Clients with a live package who haven't added any account yet, with how
  // many "add your account" reminders they've had this package period.
  const noAccountSubs = [...subByUser.values()].filter((s) => isLive(s) && !byUser.has(s.user_id));
  const reminders = new Map<string, number>();
  if (noAccountSubs.length) {
    const { data: sent } = await admin
      .from("package_reminders")
      .select("subscription_id, period_end, status")
      .in("subscription_id", noAccountSubs.map((s) => s.id))
      .like("kind", "add_account_%")
      .eq("status", "sent");
    for (const r of sent ?? []) {
      const sub = noAccountSubs.find((s) => s.id === r.subscription_id);
      if (sub && (r.period_end as string) === (sub.renews_on ?? "9999-12-31")) {
        reminders.set(sub.id, (reminders.get(sub.id) ?? 0) + 1);
      }
    }
  }
  const paidNoAccount = noAccountSubs
    .map((s) => {
      const profile = profileById.get(s.user_id);
      return {
        client: { id: s.user_id, name: profile?.full_name || null, email: profile?.email || null },
        packageName: isPlanId(s.plan_id) ? getPlan(s.plan_id).name : s.plan_id,
        trial: s.status === "trial",
        since: s.created_at,
        renewsOn: s.renews_on,
        remindersSent: reminders.get(s.id) ?? 0,
        daysSincePaid: Math.max(0, Math.floor((Date.now() - new Date(s.created_at).getTime()) / (24 * 60 * 60 * 1000))),
      };
    })
    .sort((a, b) => (a.since < b.since ? -1 : 1));

  return NextResponse.json({ accounts: rows, paidNoAccount });
}
