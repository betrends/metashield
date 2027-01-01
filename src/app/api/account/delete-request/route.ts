// A client asks for their account and data to be removed. It goes to the
// team as a support ticket; nothing is deleted automatically.

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { sendStaffAlert } from "@/lib/email/staff-alert";
import { tooMany, withinLimit } from "@/lib/server/rate-limit";

export async function POST() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  if (!(await withinLimit({ key: `delete-request:${user.id}`, limit: 2, windowSeconds: 24 * 60 * 60 }))) return tooMany();

  const name = (user.user_metadata?.full_name as string | undefined) || user.email;
  const { error } = await createAdminClient().from("contact_submissions").insert({
    source: "contact_form",
    name,
    email: user.email,
    phone: (user.user_metadata?.phone as string | undefined) || null,
    message: "Please delete my account and data.",
    metadata: { type: "delete_request", userId: user.id },
  });
  if (error) return NextResponse.json({ error: "failed" }, { status: 500 });
  await sendStaffAlert({ subject: "Account deletion request", lines: [`${name} asked for their account and data to be deleted.`], link: "/admin/support", client: { name, phone: user.user_metadata?.phone as string | undefined, about: "your request to delete your account" } });
  return NextResponse.json({ ok: true });
}
