// The signed-in client's monthly checks.
//   GET  → each protected account's check (due / overdue / reviewing / passed …)
//          and this month's team check booking.
//   POST { accountId, answers } → submit this month's check for one account.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { loadMonthlyChecks } from "@/lib/server/monthly-checks";
import {
  bookingDays,
  bookingMonth,
  needsClientAction,
  parseAnswers,
  type TeamCheckBooking,
} from "@/lib/portal/monthly-checks";
import { displayHandle } from "@/lib/portal/profile-links";

export const dynamic = "force-dynamic";

async function currentUser() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const admin = createAdminClient();
  const result = await loadMonthlyChecks(admin, { userId: user.id }).catch((e) => {
    console.error("[monthly-checks] load failed:", e);
    return { ready: false as const };
  });
  if (!result.ready) return NextResponse.json({ ready: false, accounts: [], booking: null });

  const month = bookingMonth(result.today);
  let booking: TeamCheckBooking | null = null;
  if (result.checks.length) {
    const { data } = await admin
      .from("team_check_bookings")
      .select("id, month, slot_at, status, client_note, team_note")
      .eq("user_id", user.id)
      .eq("month", month)
      .maybeSingle();
    if (data) {
      booking = {
        id: data.id,
        month: data.month,
        slotAt: data.slot_at,
        status: data.status,
        clientNote: data.client_note,
        teamNote: data.team_note,
      };
    }
  }

  return NextResponse.json({
    ready: true,
    today: result.today,
    accounts: result.checks.map((c) => ({
      id: c.accountId,
      handle: displayHandle(c.platform, c.handle),
      platform: c.platform,
      state: c.state,
    })),
    // The team check button shows from the 1st of each month for anyone
    // with a protected account.
    booking,
    bookingDays: result.checks.length ? bookingDays(result.today) : [],
  });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { accountId?: unknown; answers?: unknown } | null;
  const accountId = typeof body?.accountId === "string" ? body.accountId : "";
  const answers = parseAnswers(body?.answers);
  if (!accountId || !answers) return NextResponse.json({ error: "Please answer every question." }, { status: 400 });

  const admin = createAdminClient();
  const result = await loadMonthlyChecks(admin, { userId: user.id });
  if (!result.ready) return NextResponse.json({ error: "Monthly checks aren't switched on yet." }, { status: 503 });
  const check = result.checks.find((c) => c.accountId === accountId);
  if (!check) return NextResponse.json({ error: "This account isn't protected by your package." }, { status: 404 });
  if (!needsClientAction(check.state)) {
    return NextResponse.json({ error: "There's no check due for this account right now." }, { status: 409 });
  }

  const { error } = await admin.from("monthly_checks").upsert(
    {
      account_id: accountId,
      user_id: user.id,
      due_on: check.dueOn,
      answers,
      submitted_at: new Date().toISOString(),
      team_status: "waiting",
    },
    { onConflict: "account_id,due_on" },
  );
  if (error) {
    console.error("[monthly-checks] submit failed:", error);
    return NextResponse.json({ error: "Couldn't save your answers. Please try again." }, { status: 500 });
  }
  const after = await loadMonthlyChecks(admin, { userId: user.id });
  const state = after.ready ? after.checks.find((c) => c.accountId === accountId)?.state ?? null : null;
  return NextResponse.json({ ok: true, state });
}
