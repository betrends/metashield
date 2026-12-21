// The signed-in client's monthly checks.
//   GET  → each protected account's check (due / overdue / reviewing / passed …)
//          and this month's team check booking.
//   POST { answers } → submit this month's check for every account that's due.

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

  // One set of answers covers every account whose check is due (or the
  // accounts listed in accountIds / accountId, if given).
  const body = (await request.json().catch(() => null)) as
    | { accountId?: unknown; accountIds?: unknown; answers?: unknown }
    | null;
  const asked = Array.isArray(body?.accountIds)
    ? body.accountIds.filter((x): x is string => typeof x === "string")
    : typeof body?.accountId === "string"
      ? [body.accountId]
      : null;
  const answers = parseAnswers(body?.answers);
  if (!answers) return NextResponse.json({ error: "Please answer every question." }, { status: 400 });

  const admin = createAdminClient();
  const result = await loadMonthlyChecks(admin, { userId: user.id });
  if (!result.ready) return NextResponse.json({ error: "Monthly checks aren't switched on yet." }, { status: 503 });
  const due = result.checks.filter(
    (c) => needsClientAction(c.state) && (!asked || asked.includes(c.accountId)),
  );
  if (!due.length) {
    return NextResponse.json({ error: "There's no check due right now." }, { status: 409 });
  }

  const submittedAt = new Date().toISOString();
  const { error } = await admin.from("monthly_checks").upsert(
    due.map((c) => ({
      account_id: c.accountId,
      user_id: user.id,
      due_on: c.dueOn,
      answers,
      submitted_at: submittedAt,
      team_status: "waiting",
    })),
    { onConflict: "account_id,due_on" },
  );
  if (error) {
    console.error("[monthly-checks] submit failed:", error);
    return NextResponse.json({ error: "Couldn't save your answers. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, checked: due.length });
}
