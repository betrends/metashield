// Changes the signed-in person's password. Asks for the current one, so a
// phone left unlocked isn't enough, and signs out every other device.

import { NextResponse } from "next/server";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { passwordProblem } from "@/lib/password";
import { tooMany, withinLimit } from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  const problem = passwordProblem(next, user.email);
  if (problem) return NextResponse.json({ error: "invalid", message: problem }, { status: 400 });
  if (!(await withinLimit({ key: `change-password:${user.id}`, limit: 6, windowSeconds: 15 * 60 }))) return tooMany();

  // Checked with a separate connection so the current session isn't touched.
  const checker = createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: check, error: wrong } = await checker.auth.signInWithPassword({ email: user.email, password: current });
  if (wrong) return NextResponse.json({ error: "wrong_password", message: "Your current password isn't right." }, { status: 400 });
  if (check.session) await checker.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    const message =
      error.code === "same_password"
        ? "Choose a password different from your current one."
        : error.code === "weak_password"
          ? "That password has appeared in a data leak. Choose another."
          : "Couldn't save your new password. Please try again.";
    return NextResponse.json({ error: "invalid", message }, { status: 400 });
  }
  await supabase.auth.signOut({ scope: "others" });
  return NextResponse.json({ ok: true });
}
