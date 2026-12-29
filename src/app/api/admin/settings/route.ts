// Admin settings: security, alerts and the notice clients see, plus which
// outside services are connected (yes/no only, never the keys).

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";
import { logActivity } from "@/lib/server/audit";
import { cleanSettings, getSettings, saveSettings, type AppSettings } from "@/lib/server/settings";

export async function GET() {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const admin = createAdminClient();
  const [settings, migrated] = await Promise.all([getSettings(admin), admin.from("app_settings").select("id").limit(1)]);
  const set = (name: string) => !!process.env[name];
  return NextResponse.json({
    settings,
    ready: !migrated.error,
    adminEmail: role.email,
    twoStep: role.mfa.enrolled,
    services: [
      { name: "Email (Resend)", ok: set("RESEND_API_KEY") && set("RESEND_FROM_EMAIL"), help: "Receipts, alerts and password resets" },
      { name: "Team inbox", ok: set("NOTIFY_EMAIL"), help: "Where alerts are sent" },
      { name: "Paystack", ok: set("PAYSTACK_SECRET_KEY"), help: "Card payments and renewals" },
      { name: "Korapay", ok: set("KORAPAY_SECRET_KEY"), help: "Backup card payments" },
      { name: "AI assistant", ok: set("ANTHROPIC_API_KEY"), help: "Answers questions in the client dashboard" },
      { name: "Daily jobs", ok: set("CRON_SECRET"), help: "Reminders and unfinished payments" },
    ],
  });
}

export async function PATCH(request: Request) {
  const role = await requireStaff("admin");
  if (!role) return denied();
  const admin = createAdminClient();
  const before = await getSettings(admin);
  const after = cleanSettings(await request.json().catch(() => null), before);
  // Turning this on without having it yourself would lock you out.
  if (after.requireStaffTwoStep && !before.requireStaffTwoStep && !role.mfa.enrolled) {
    return NextResponse.json({ error: "enroll_first", message: "Turn on two-step sign-in for your own account first." }, { status: 409 });
  }
  if (!(await saveSettings(admin, after, role.email))) {
    return NextResponse.json({ error: "save_failed", message: "Couldn't save. Run database update 029 in Supabase if you haven't yet." }, { status: 500 });
  }
  const changed = Object.fromEntries((Object.keys(after) as (keyof AppSettings)[]).filter((k) => after[k] !== before[k]).map((k) => [k, after[k]]));
  await logActivity(admin, role, { action: "settings.changed", targetType: "settings", detail: changed });
  return NextResponse.json({ ok: true, settings: after });
}
