// Emails a password reset link (made on the server, sent with Resend).
// Used by "Forgot password" and by admins after changing a client's email.
// Returns false if there's no account for the email or sending failed.

import type { SupabaseClient } from "@supabase/supabase-js";
import { passwordResetEmail } from "@/lib/email-templates";
import { senderFrom } from "@/lib/server/sender";

export async function sendPasswordResetEmail(admin: SupabaseClient, email: string, siteUrl: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error("[password-reset] RESEND_API_KEY not configured");
    return false;
  }
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${siteUrl}/portal/reset-password` },
  });
  if (error || !data?.properties?.hashed_token) {
    if (error && !/not.?found|no user/i.test(error.message)) console.error("[password-reset] link failed:", error.message);
    return false;
  }
  const resetUrl = `${siteUrl}/portal/reset-password?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery`;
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
    return true;
  } catch (err) {
    console.error("[password-reset] send failed:", err);
    return false;
  }
}
