// Admin: change the email a client signs in with (e.g. they lost access to
// the old one), optionally emailing a password reset link to the new one.
// POST { email, sendReset } — Gated to ADMIN_EMAIL. Check it's really the
// client (phone on file, payment details) before using it.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/server/audit";
import { denied, requireStaff } from "@/lib/admin/auth";
import { sendPasswordResetEmail } from "@/lib/server/password-reset";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = await requireStaff("admin");
  if (!role) return denied();

  const body = (await request.json().catch(() => null)) as { email?: unknown; sendReset?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const admin = createAdminClient();
  const { data: target } = await admin.auth.admin.getUserById(id);
  if (!target?.user) return NextResponse.json({ error: "Client not found." }, { status: 404 });
  if (target.user.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase()) return NextResponse.json({ error: "Can't change the admin account here." }, { status: 400 });
  const oldEmail = target.user.email ?? "";
  if (oldEmail.toLowerCase() === email) return NextResponse.json({ error: "That's already their email." }, { status: 400 });

  const { error } = await admin.auth.admin.updateUserById(id, { email, email_confirm: true });
  if (error) {
    const taken = /already|registered|exists|duplicate/i.test(error.message);
    console.error("[admin change email] failed:", error.message);
    return NextResponse.json(
      { error: taken ? "Another account already uses that email." : "Couldn't change the email. Please try again." },
      { status: taken ? 409 : 500 },
    );
  }
  await admin.from("profiles").update({ email }).eq("id", id);
  await logActivity(admin, role, { action: "client.email_changed", targetType: "client", targetId: id, detail: { from: oldEmail, to: email } });

  let resetSent = false;
  if (body?.sendReset !== false) {
    const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    resetSent = await sendPasswordResetEmail(admin, email, site);
  }
  return NextResponse.json({ ok: true, email, resetSent });
}
