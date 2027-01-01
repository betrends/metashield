// A client's phone number, from the places they may have given one, most
// direct first.

import type { SupabaseClient } from "@supabase/supabase-js";

const clean = (v: unknown) => (typeof v === "string" && v.replace(/\D/g, "").length >= 7 ? v.trim() : null);

export async function findClientPhone(
  admin: SupabaseClient,
  userId: string,
  caseId?: string | null,
): Promise<{ phone: string | null; source: string | null }> {
  const [{ data: profile }, { data: userData }] = await Promise.all([
    admin.from("profiles").select("phone").eq("id", userId).maybeSingle(),
    admin.auth.admin.getUserById(userId),
  ]);
  const user = userData?.user;

  let phone = clean(profile?.phone) ?? clean(user?.user_metadata?.phone);
  let source = phone ? "Client's profile" : null;

  if (!phone && user?.email) {
    const { data: lead } = await admin
      .from("contact_submissions")
      .select("phone, created_at")
      .ilike("email", user.email)
      .not("phone", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    phone = clean(lead?.phone);
    if (phone) source = "Given on the eligibility check";
  }

  if (!phone) {
    let form = admin.from("recovery_form_submissions").select("answers, submitted_at").eq("user_id", userId);
    if (caseId) form = form.eq("case_id", caseId);
    const { data: forms } = await form.order("submitted_at", { ascending: false }).limit(1);
    const answers = (forms?.[0]?.answers ?? {}) as Record<string, unknown>;
    phone = clean(answers.instagram_phone);
    if (phone) source = "Phone on the client's account (recovery form)";
  }

  return { phone, source };
}
