// Admin: monthly checks across all protected accounts, and team check
// bookings. Admins only.
//   review   — submitted checks waiting for the team (any "No" answers shown)
//   overdue  — 14+ days past due and not done
//   due      — due, not done yet (under 14 days)
//   issues   — the team marked "needs attention" this month
//   bookings — this month's team check bookings (and next month's)

import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { loadMonthlyChecks } from "@/lib/server/monthly-checks";
import { bookingMonth, flaggedQuestions } from "@/lib/portal/monthly-checks";
import { displayHandle, profileUrl } from "@/lib/portal/profile-links";

export const dynamic = "force-dynamic";

type Profile = { id: string; full_name: string | null; email: string | null; phone?: string | null };

export async function GET() {
  const role = await getAdminRole();
  if (!role || role.type !== "admin") return NextResponse.json({ error: "not_authorized" }, { status: 403 });

  const admin = createAdminClient();
  const result = await loadMonthlyChecks(admin).catch((e) => {
    console.error("[admin monthly-checks] load failed:", e);
    return { ready: false as const };
  });
  if (!result.ready) return NextResponse.json({ ready: false });

  const month = bookingMonth(result.today);
  const { data: bookingRows } = await admin
    .from("team_check_bookings")
    .select("id, user_id, month, slot_at, status, client_note, team_note")
    .gte("month", month)
    .order("slot_at", { ascending: true })
    .limit(500);

  const userIds = new Set<string>([...result.checks.map((c) => c.userId), ...(bookingRows ?? []).map((b) => b.user_id as string)]);
  const profiles = new Map<string, Profile>();
  const idList = [...userIds];
  for (let i = 0; i < idList.length; i += 200) {
    const { data } = await admin.from("profiles").select("id, full_name, email").in("id", idList.slice(i, i + 200));
    for (const p of (data ?? []) as Profile[]) profiles.set(p.id, p);
  }
  const client = (userId: string) => {
    const p = profiles.get(userId);
    return { userId, name: p?.full_name || p?.email || "Client", email: p?.email ?? null };
  };

  const item = (c: (typeof result.checks)[number]) => ({
    checkId: c.row?.id ?? null,
    accountId: c.accountId,
    handle: displayHandle(c.platform, c.handle),
    platform: c.platform,
    profileUrl: profileUrl(c.platform, c.handle),
    dueOn: c.dueOn,
    state: c.state,
    submittedAt: c.row?.submitted_at ?? null,
    flagged: flaggedQuestions(c.row?.answers).map((q) => ({ id: q.id, text: q.text })),
    teamNote: c.row?.team_note ?? null,
    client: client(c.userId),
  });

  const byKey = (k: string) => result.checks.filter((c) => c.state.key === k).map(item);
  const review = byKey("reviewing").sort((a, b) => b.flagged.length - a.flagged.length || (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const overdue = byKey("overdue").sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const due = byKey("due").sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const issues = byKey("issue");
  const passed = byKey("passed").length;

  const accountsByUser = new Map<string, string[]>();
  for (const c of result.checks) {
    const list = accountsByUser.get(c.userId) ?? [];
    list.push(`${displayHandle(c.platform, c.handle)} (${c.platform})`);
    accountsByUser.set(c.userId, list);
  }
  const bookings = (bookingRows ?? [])
    .filter((b) => b.status !== "cancelled")
    .map((b) => ({
      id: b.id as string,
      month: b.month as string,
      slotAt: b.slot_at as string,
      status: b.status as string,
      clientNote: (b.client_note as string | null) ?? null,
      teamNote: (b.team_note as string | null) ?? null,
      client: client(b.user_id as string),
      accounts: accountsByUser.get(b.user_id as string) ?? [],
    }));

  return NextResponse.json({
    ready: true,
    today: result.today,
    counts: {
      protected: result.checks.length,
      review: review.length,
      flagged: review.filter((r) => r.flagged.length > 0).length,
      overdue: overdue.length,
      due: due.length,
      issues: issues.length,
      passed,
      bookingsUpcoming: bookings.filter((b) => b.status === "booked").length,
    },
    review,
    overdue,
    due,
    issues,
    bookings,
  });
}
