// Forgot password: emails a reset link through Resend (Supabase's own
// email service only reaches the team's addresses and a few emails an
// hour). The link opens /portal/reset-password, which verifies it.
// Always answers { ok: true } so it can't be used to find out who has an
// account. Each address can be sent a link at most once a minute.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { passwordResetEmail } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const recent = new Map<string, number>(); // email → last sent (per server instance)

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const last = recent.get(email) ?? 0;
  if (Date.now() - last < 60 * 1000) return NextResponse.json({ error: "too_soon" }, { status: 429 });
  recent.set(email, Date.now());
  if (recent.size > 5000) recent.clear();

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error("[forgot-password] RESEND_API_KEY not configured");
    return NextResponse.json({ ok: true });
  }

  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${site}/portal/reset-password` },
  });
  // No account with that email (or another problem): same answer, no email.
  if (error || !data?.properties?.hashed_token) {
    if (error && !/not.?found|no user/i.test(error.message)) console.error("[forgot-password] link failed:", error.message);
    return NextResponse.json({ ok: true });
  }

  const resetUrl = `${site}/portal/reset-password?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery`;
  try {
    const { Resend } = await import("resend");
    const { error: sendError } = await new Resend(resendKey).emails.send({
      from: senderFrom(),
      to: email,
      subject: "Reset your MetaShield password",
      html: passwordResetEmail({
        name: (data.user?.user_metadata?.full_name as string | undefined) || "",
        resetUrl,
      }),
    });
    if (sendError) throw new Error(JSON.stringify(sendError));
  } catch (err) {
    console.error("[forgot-password] send failed:", err);
  }
  return NextResponse.json({ ok: true });
}
