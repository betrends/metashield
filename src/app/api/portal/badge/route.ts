// The signed-in client's "Protected by MetaShield" badge for one of their
// protected accounts: GET ?account=<id>&format=square|story&look=sky|midnight → PNG.
// Only for accounts their package covers. &download=1 saves it as a file.

import { NextResponse } from "next/server";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { coveredAccountIds } from "@/lib/portal/account-limits";
import { renderBadge, type BadgeFormat, type BadgeLook } from "@/lib/server/badge";
import { displayHandle } from "@/lib/portal/profile-links";

export async function GET(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const url = new URL(request.url);
  const accountId = url.searchParams.get("account") ?? "";
  const format: BadgeFormat = url.searchParams.get("format") === "story" ? "story" : "square";
  const look: BadgeLook = url.searchParams.get("look") === "midnight" ? "midnight" : "sky";

  const admin = createAdminClient();
  const [{ data: accounts }, { data: sub }] = await Promise.all([
    admin.from("accounts").select("id, handle, platform, created_at, verification, verified_at").eq("user_id", user.id),
    admin.from("subscriptions").select("plan_id, status, renews_on").eq("user_id", user.id).in("status", ["active", "trial"]).maybeSingle(),
  ]);
  const list = accounts ?? [];
  const account = list.find((a) => a.id === accountId);
  if (!account) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const covered = coveredAccountIds(
    list.map((a) => ({ id: a.id, platform: a.platform, createdAt: a.created_at, verification: a.verification ?? "verified" })),
    sub ? { planId: sub.plan_id, status: sub.status, renewsOn: sub.renews_on } : null,
  );
  if (!covered.has(account.id)) return NextResponse.json({ error: "not_protected" }, { status: 403 });

  const since = new Date((account.verified_at as string | null) ?? (account.created_at as string)).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
  const image = await renderBadge({
    handle: displayHandle(String(account.platform), String(account.handle)),
    platform: String(account.platform),
    since,
    format,
    look,
  });
  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "private, max-age=3600");
  if (url.searchParams.get("download") === "1") {
    const slug = String(account.handle).replace(/[^a-z0-9._-]+/gi, "").slice(0, 40) || "account";
    headers.set("Content-Disposition", `attachment; filename="metashield-protected-${slug}-${look}-${format}.png"`);
  }
  return new Response(image.body, { status: 200, headers });
}
