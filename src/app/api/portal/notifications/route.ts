// The client dashboard's bell and payment banner: saved notifications, new
// messages from the team, and payment problems that are still open.

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { paymentProblems } from "@/lib/server/payment-problems";
import { getSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

async function currentUser() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  return user;
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  const admin = createAdminClient();
  const [saved, messages, problems, settings] = await Promise.all([
    admin
      .from("notifications")
      .select("id, kind, severity, title, body, href, read_at, resolved_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("messages")
      .select("id, author_name, body, case_id, created_at, read_at")
      .eq("user_id", user.id)
      .eq("from_role", "team")
      .order("created_at", { ascending: false })
      .limit(15),
    paymentProblems(admin, user.id),
    getSettings(admin),
  ]);

  const items = [
    ...(saved.data ?? []).map((n) => ({
      id: n.id as string,
      type: "notice" as const,
      severity: n.resolved_at ? "info" : (n.severity as string),
      title: n.title as string,
      body: (n.body as string | null) ?? "",
      href: (n.href as string | null) ?? null,
      read: !!n.read_at,
      at: n.created_at as string,
    })),
    ...(messages.data ?? []).map((m) => ({
      id: m.id as string,
      type: "message" as const,
      severity: "info",
      title: m.author_name as string,
      body: m.body as string,
      href: "/portal/messages",
      read: !!m.read_at,
      at: m.created_at as string,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 25);

  return NextResponse.json({
    items,
    unread: items.filter((i) => !i.read).length,
    problems: problems.map(({ userId: _owner, ...p }) => p),
    notice: settings.portalNotice,
  });
}

/** Marks everything in the bell as read. */
export async function PATCH() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  await createAdminClient().from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  return NextResponse.json({ ok: true });
}
