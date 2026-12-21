// Book (or change) this month's team check.
//   POST { slotAt, note? } — slotAt must be one of the offered times.
// One booking per client per month. The team gets an email.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { loadMonthlyChecks } from "@/lib/server/monthly-checks";
import { bookingMonth, isBookableSlot, prettySlot } from "@/lib/portal/monthly-checks";
import { displayHandle } from "@/lib/portal/profile-links";
import { sendStaffAlert } from "@/lib/email/staff-alert";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { slotAt?: unknown; note?: unknown } | null;
  const slotAt = typeof body?.slotAt === "string" ? body.slotAt : "";
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";

  const admin = createAdminClient();
  const result = await loadMonthlyChecks(admin, { userId: user.id });
  if (!result.ready) return NextResponse.json({ error: "Team checks aren't switched on yet." }, { status: 503 });
  if (!result.checks.length) {
    return NextResponse.json({ error: "Team checks come with a package once an account is protected." }, { status: 403 });
  }
  if (!isBookableSlot(slotAt, result.today)) {
    return NextResponse.json({ error: "Please pick one of the times shown." }, { status: 400 });
  }

  const month = bookingMonth(result.today);
  const { data: existing } = await admin
    .from("team_check_bookings")
    .select("id, status")
    .eq("user_id", user.id)
    .eq("month", month)
    .maybeSingle();
  if (existing?.status === "done") {
    return NextResponse.json({ error: "Your team check for this month is already done." }, { status: 409 });
  }

  const { error } = await admin.from("team_check_bookings").upsert(
    {
      user_id: user.id,
      month,
      slot_at: new Date(slotAt).toISOString(),
      client_note: note || null,
      status: "booked",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,month" },
  );
  if (error) {
    console.error("[team-check] booking failed:", error);
    return NextResponse.json({ error: "Couldn't save your booking. Please try again." }, { status: 500 });
  }

  const name = (user.user_metadata?.full_name as string | undefined) || user.email || "A client";
  await sendStaffAlert({
    subject: `${existing ? "Team check moved" : "New team check booked"}: ${name}, ${prettySlot(slotAt)}`,
    lines: [
      `${name} (${user.email ?? "no email"}) ${existing ? "moved their" : "booked a"} monthly team check for ${prettySlot(slotAt)} (Lagos time).`,
      `Accounts: ${result.checks.map((c) => `${displayHandle(c.platform, c.handle)} (${c.platform})`).join(", ")}`,
      ...(note ? [`Their note: ${note}`] : []),
    ],
    link: "/admin/monthly-checks",
    to: [process.env.ADMIN_EMAIL],
  }).catch(() => {});

  return NextResponse.json({ ok: true, booking: { month, slotAt: new Date(slotAt).toISOString(), status: "booked", clientNote: note || null } });
}
