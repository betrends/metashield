// The signed-in client's own name and phone number.

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { name?: unknown; phone?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 100) : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  if (!name) return NextResponse.json({ error: "invalid", message: "Enter your name." }, { status: 400 });
  if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) {
    return NextResponse.json({ error: "invalid", message: "Enter a valid phone number." }, { status: 400 });
  }

  const { error } = await supabase.auth.updateUser({ data: { full_name: name, phone } });
  if (error) return NextResponse.json({ error: "update_failed", message: "Couldn't save. Please try again." }, { status: 500 });
  await createAdminClient().from("profiles").update({ full_name: name, phone: phone || null }).eq("id", user.id);
  return NextResponse.json({ ok: true });
}
