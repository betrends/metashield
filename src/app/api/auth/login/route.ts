// Signs in with email and password. Runs on the server so that guessing can
// be slowed down, and the answer never says whether an email has an account.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasTwoStep, staffRoleFor } from "@/lib/admin/auth";
import { clientIp, tooMany, withinLimit } from "@/lib/server/rate-limit";

const QUARTER_HOUR = 15 * 60;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || email.length > 254 || !password || password.length > 200) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 400 });
  }

  const ip = clientIp(request);
  const allowed = await withinLimit(
    { key: `login:${ip}:${email}`, limit: 8, windowSeconds: QUARTER_HOUR },
    { key: `login-ip:${ip}`, limit: 40, windowSeconds: QUARTER_HOUR },
    // Many addresses guessing at one account.
    { key: `login-email:${email}`, limit: 30, windowSeconds: 60 * 60 },
  );
  if (!allowed) return tooMany();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") return NextResponse.json({ error: "email_not_confirmed" }, { status: 403 });
    if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
      console.error("[login] auth service unavailable:", error.message);
      return NextResponse.json({ error: "unavailable" }, { status: 503 });
    }
    if (error?.status === 429) return tooMany();
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  if (hasTwoStep(data.user)) return NextResponse.json({ ok: true, twoStep: true });
  const role = await staffRoleFor(data.user);
  return NextResponse.json({ ok: true, twoStep: false, staff: role?.type ?? null });
}
