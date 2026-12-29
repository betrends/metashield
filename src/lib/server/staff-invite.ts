// Invites a team member: they get a one-time link to choose their own
// password, so nobody else ever knows it.

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeHtml } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";

/** Makes sure a login exists. Never changes an existing person's password. */
export async function ensureLogin(admin: SupabaseClient, email: string, name: string): Promise<"created" | "existing" | "failed"> {
  const { error } = await admin.auth.admin.createUser({
    email,
    password: randomBytes(32).toString("base64url"),
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (!error) return "created";
  if (error.code === "email_exists" || error.code === "user_already_exists" || /already/i.test(error.message)) return "existing";
  console.error("[invite] couldn't create login:", error.message);
  return "failed";
}

export async function sendStaffInvite(
  admin: SupabaseClient,
  who: { email: string; name: string; role: "agent" | "support" },
  site: string,
): Promise<{ link: string | null; emailed: boolean }> {
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: who.email });
  const token = data?.properties?.hashed_token;
  if (error || !token) {
    console.error("[invite] link failed:", error?.message);
    return { link: null, emailed: false };
  }
  const link = `${site}/portal/reset-password?token_hash=${encodeURIComponent(token)}&type=recovery&team=1`;
  const key = process.env.RESEND_API_KEY;
  if (!key) return { link, emailed: false };
  try {
    const { Resend } = await import("resend");
    const { error: sendError } = await new Resend(key).emails.send({
      from: senderFrom(),
      to: who.email,
      subject: "You've been added to the MetaShield team",
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 20px;color:#0c1c2f;line-height:1.6">
<h1 style="font-size:22px;margin:0 0 16px">Welcome to the team, ${escapeHtml(who.name.split(" ")[0])}</h1>
<p>You've been added to MetaShield as ${who.role === "support" ? "a support team member" : "an agent"}. Choose your password to sign in.</p>
<p style="margin:28px 0"><a href="${link}" style="background:#62b8f7;color:#0c1c2f;text-decoration:none;padding:13px 26px;border-radius:999px;font-weight:bold;display:inline-block">Choose my password</a></p>
<p style="font-size:13px;color:#4a627b">The link works once and expires after about an hour. If it has expired, ask for a new one. If you weren't expecting this, ignore it.</p></div>`,
      text: `You've been added to MetaShield. Choose your password: ${link}`,
    });
    if (sendError) throw new Error(JSON.stringify(sendError));
    return { link, emailed: true };
  } catch (err) {
    console.error("[invite] email failed:", err);
    return { link, emailed: false };
  }
}
