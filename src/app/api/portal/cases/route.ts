// Creates a recovery case for the signed-in client. The rules (fee, stage,
// agent, free recovery) live in lib/server/open-case.ts.

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { openCase } from "@/lib/server/open-case";
import { tooMany, withinLimit } from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  if (!(await withinLimit({ key: `case:${user.id}`, limit: 6, windowSeconds: 60 * 60 }))) return tooMany();

  const result = await openCase(createAdminClient(), user, body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ id: result.id, coveredBy: result.coveredBy });
}
