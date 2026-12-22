// Emails a signed-in client the results of the health check they just ran.
// POST { checkId } — the check must be theirs and less than 15 minutes old
// (so the link can't be used to send emails later or about someone else).
// Clients without a package get a bold Account Protection pitch.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { activePackageFor } from "@/lib/server/packages";
import { healthCheckResultsEmail, healthCheckResultsSubject } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";

const LEVELS = ["low", "medium", "high"] as const;
type Level = (typeof LEVELS)[number];
const asLevel = (v: unknown): Level => (LEVELS.includes(v as Level) ? (v as Level) : "medium");

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { checkId?: unknown } | null;
  const checkId = typeof body?.checkId === "string" ? body.checkId : "";
  if (!checkId) return NextResponse.json({ error: "missing_check" }, { status: 400 });

  const admin = createAdminClient();
  const { data: check } = await admin
    .from("health_checks")
    .select("id, user_id, handle, platform, health, level, categories, created_at")
    .eq("id", checkId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!check) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (Date.now() - new Date(check.created_at as string).getTime() > 15 * 60 * 1000) {
    return NextResponse.json({ error: "too_old" }, { status: 409 });
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return NextResponse.json({ error: "email_not_configured" }, { status: 503 });

  const pkg = await activePackageFor(admin, user.id);
  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const categories = (Array.isArray(check.categories) ? check.categories : [])
    .filter((c): c is { label: string; level: unknown } => !!c && typeof (c as { label?: unknown }).label === "string")
    .map((c) => ({ label: c.label, level: asLevel(c.level) }));
  const input = {
    handle: String(check.handle),
    health: Number(check.health),
    level: asLevel(check.level),
  };

  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(resendKey).emails.send({
      from: senderFrom(),
      to: user.email,
      subject: healthCheckResultsSubject(input),
      html: healthCheckResultsEmail({
        ...input,
        name: (user.user_metadata?.full_name as string | undefined) || "",
        platform: String(check.platform),
        categories,
        subscribeUrl: `${site}/portal/billing`,
        historyUrl: `${site}/portal/health-checks`,
        protectedBy: pkg?.plan.name ?? null,
      }),
    });
    if (error) throw new Error(JSON.stringify(error));
  } catch (err) {
    console.error("[health-check email] failed:", err);
    return NextResponse.json({ error: "send_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
