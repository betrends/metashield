// The team's check on an account a client added (admin only).
// POST { action: "verify" }                  → live: it counts as protected
// POST { action: "reject", reason: string }  → deactivated, disabled or
//                                              not found: not covered
// The client gets an email either way.

import { logActivity } from "@/lib/server/audit";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { denied, requireStaff } from "@/lib/admin/auth";
import { accountCheckEmail } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";
import { displayHandle } from "@/lib/portal/profile-links";
import { recoveryWhatsappUrl } from "@/lib/site-config";

const REASONS = ["Deactivated or disabled", "Account not found", "Wrong username", "Other"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await requireStaff("protection.manage");
  if (!role) return denied();
  const { id } = await params;
  let body: { action?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const verify = body.action === "verify";
  if (!verify && body.action !== "reject") return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  const reason = typeof body.reason === "string" && REASONS.includes(body.reason) ? body.reason : verify ? null : "Other";

  const admin = createAdminClient();
  const { data: account, error: readError } = await admin
    .from("accounts")
    .select("id, user_id, handle, platform")
    .eq("id", id)
    .maybeSingle();
  if (readError || !account) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const { error } = await admin
    .from("accounts")
    .update({
      verification: verify ? "verified" : "rejected",
      verification_note: verify ? null : reason,
      verified_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    console.error("Account check failed:", error);
    return NextResponse.json({ error: "update_failed", message: error.message }, { status: 500 });
  }

  await logActivity(admin, role, { action: verify ? "account.verified" : "account.rejected", targetType: "client", targetId: account.user_id as string, detail: { handle: account.handle, reason } });

  // Tell the client.
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const { data: owner } = await admin.auth.admin.getUserById(account.user_id as string);
      const to = owner?.user?.email;
      if (to) {
        const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
        const handle = displayHandle(account.platform as string, account.handle as string);
        const { Resend } = await import("resend");
        await new Resend(resendKey).emails.send({
          from: senderFrom(),
          to,
          subject: verify ? `${handle} is now protected` : `We couldn't verify ${handle}`,
          html: accountCheckEmail({
            name: (owner.user?.user_metadata?.full_name as string | undefined) || "",
            handle,
            platform: account.platform as string,
            verified: verify,
            reason: reason ?? undefined,
            portalUrl: `${site}/portal`,
            whatsappUrl: recoveryWhatsappUrl(handle),
          }),
        });
      }
    } catch (e) {
      console.error("Account check email failed:", e);
    }
  }

  return NextResponse.json({ ok: true });
}
