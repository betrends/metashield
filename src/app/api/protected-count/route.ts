// Public: how many accounts MetaShield is protecting right now, for the
// homepage. Only the number is returned. Below MIN_TO_SHOW it returns null
// so the homepage line stays hidden until the number is worth showing.
// Vercel's CDN keeps the answer for an hour, so the database is read at
// most about once an hour however many people open the homepage.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { countProtectedAccounts } from "@/lib/server/protected-count";

export const dynamic = "force-dynamic";

const MIN_TO_SHOW = 10;

export async function GET() {
  let count: number | null = null;
  try {
    const n = await countProtectedAccounts(createAdminClient());
    count = n >= MIN_TO_SHOW ? n : null;
  } catch (err) {
    console.error("[protected-count] failed:", err);
    return NextResponse.json({ count: null }, { headers: { "cache-control": "public, s-maxage=300" } });
  }
  return NextResponse.json(
    { count },
    { headers: { "cache-control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
