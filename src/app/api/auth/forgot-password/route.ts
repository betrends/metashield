// Forgot password: emails a reset link through Resend (Supabase's own
// email service only reaches the team's addresses and a few emails an
// hour). The link opens /portal/reset-password, which verifies it.
// Always answers { ok: true } so it can't be used to find out who has an
// account. Each address can be sent a link at most once a minute.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { sendPasswordResetEmail } from "@/lib/server/password-reset";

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

  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  await sendPasswordResetEmail(createAdminClient(), email, site);
  // Same answer whether or not the account exists.
  return NextResponse.json({ ok: true });
}
