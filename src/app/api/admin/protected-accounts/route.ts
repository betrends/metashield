// Every account clients have added, with who owns it, whether the team has
// checked it's live (verification), and whether their package covers it (same rule as the client portal: the oldest accounts of
// each kind, up to the package's limit). Admin only.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { getPlan, isPlanId } from "@/lib/portal/billing";
import { profileUrl } from "@/lib/portal/profile-links";

type AccountRow = { id: string; user_id: string; handle: string; platform: string; health: number; level: string; created_at: string; verification?: string | null; verification_note?: string | null };
type SubRow = { user_id: string; plan_id: string; status: string; renews_on: string | null };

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
    admin.from("subscriptions").select("user_id, plan_id, status, renews_on"),
    admin.from("profiles").select("id, full_name, email"),
  ]);
  if (error) {
    console.error("Failed to list accounts:", error);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  const subByUser = new Map<string, SubRow>();
  for (const s of (subs ?? []) as SubRow[]) subByUser.set(s.user_id, s);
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
  return NextResponse.json({ accounts: rows });
}
