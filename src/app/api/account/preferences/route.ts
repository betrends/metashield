// Whether the client gets tips and offers by email. Case, payment and
// security emails always go out. Uses the same list as "Unsubscribe".

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function currentEmail() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  return user?.email?.toLowerCase() ?? null;
}

export async function GET() {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  const { data } = await createAdminClient().from("email_unsubscribes").select("email").eq("email", email).maybeSingle();
  return NextResponse.json({ tips: !data });
}

export async function PATCH(request: Request) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { tips?: unknown } | null;
  if (typeof body?.tips !== "boolean") return NextResponse.json({ error: "invalid" }, { status: 400 });
  const table = createAdminClient().from("email_unsubscribes");
  const { error } = body.tips ? await table.delete().eq("email", email) : await table.upsert({ email });
  if (error) return NextResponse.json({ error: "update_failed" }, { status: 500 });
  return NextResponse.json({ ok: true, tips: body.tips });
}
