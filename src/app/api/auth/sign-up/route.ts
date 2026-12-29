// Creates a client account. The answer is the same whether or not the email
// is already registered, so it can't be used to look people up.

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { passwordProblem } from "@/lib/password";
import { clientIp, tooMany, withinLimit } from "@/lib/server/rate-limit";
import { getSettings } from "@/lib/server/settings";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR = 60 * 60;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 100) : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name) return NextResponse.json({ error: "invalid", message: "Enter your name." }, { status: 400 });
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "invalid", message: "Enter a valid email address." }, { status: 400 });
  }
  const problem = passwordProblem(password, email);
  if (problem) return NextResponse.json({ error: "invalid", message: problem }, { status: 400 });

  const ip = clientIp(request);
  const allowed = await withinLimit(
    { key: `signup-ip:${ip}`, limit: 10, windowSeconds: HOUR },
    { key: `signup-email:${email}`, limit: 4, windowSeconds: HOUR },
  );
  if (!allowed) return tooMany();

  if (!(await getSettings(createAdminClient())).signUpsOpen) {
    return NextResponse.json({ error: "closed", message: "New sign-ups are paused right now. Message us on WhatsApp and we'll help." }, { status: 403 });
  }

  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // This address must be allowed in Supabase → Authentication → URL Configuration.
    options: { data: { full_name: name }, emailRedirectTo: `${site}/portal/login?confirmed=1` },
  });
  if (error) {
    if (error.code === "user_already_exists" || /already registered/i.test(error.message)) {
      return NextResponse.json({ ok: true, signedIn: false });
    }
    if (error.status === 429) return tooMany();
    if (error.code === "weak_password") {
      return NextResponse.json({ error: "invalid", message: "That password has appeared in a data leak. Choose another." }, { status: 400 });
    }
    console.error("[sign-up] failed:", error.message);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, signedIn: !!data.session });
}
