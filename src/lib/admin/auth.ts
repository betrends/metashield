// Who may use the admin area. Every /api/admin route starts with
// requireStaff(...): hiding a button is never the protection.

import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient as createServerClient, createAdminClient } from "@/lib/supabase/server";
import { AGENT_PERMISSIONS, cleanPermissions, type Permission } from "@/lib/admin/permissions";
import { getSettings } from "@/lib/server/settings";

type Base = { userId: string; email: string; mfa: { enrolled: boolean; setupRequired: boolean } };

export type AdminRole = Base &
  (
    | { type: "admin" }
    | { type: "agent"; agentId: string; agentName: string }
    | { type: "support"; agentId: string; agentName: string; permissions: Permission[] }
  );

const norm = (email: string | null | undefined) => (email ?? "").trim().toLowerCase();

// "aal2" means the person also passed two-step sign-in this session. Only
// read after getUser() has checked the same token with Supabase.
export function assuranceLevel(accessToken: string | undefined): string {
  try {
    const payload = JSON.parse(Buffer.from(accessToken!.split(".")[1], "base64url").toString());
    return payload.aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

export const hasTwoStep = (user: User) => (user.factors ?? []).some((f) => f.status === "verified");

/** The staff role for a user, ignoring two-step sign-in. */
export async function staffRoleFor(user: User): Promise<AdminRole | null> {
  const email = norm(user.email);
  // An unconfirmed address proves nothing about who is signing in.
  if (!email || !user.email_confirmed_at) return null;
  const enrolled = hasTwoStep(user);

  const admin = createAdminClient();
  const mfa = async () => ({ enrolled, setupRequired: !enrolled && (await getSettings(admin)).requireStaffTwoStep });

  if (email === norm(process.env.ADMIN_EMAIL)) {
    return { type: "admin", userId: user.id, email, mfa: await mfa() };
  }

  // "*" keeps this working before migration 029 adds role and permissions.
  const pattern = email.replace(/([\\%_])/g, "\\$1");
  const { data: rows } = await admin.from("agents").select("*").ilike("email", pattern).eq("active", true).limit(1);
  const row = rows?.[0];
  if (!row) return null;
  const base = { userId: user.id, email, agentId: row.id as string, agentName: row.name as string, mfa: await mfa() };
  return row.role === "support"
    ? { ...base, type: "support", permissions: cleanPermissions(row.permissions) }
    : { ...base, type: "agent" };
}

export async function getAdminRole(): Promise<AdminRole | null> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  if (hasTwoStep(user)) {
    const { data } = await supabase.auth.getSession();
    if (assuranceLevel(data.session?.access_token) !== "aal2") return null;
  }
  return staffRoleFor(user);
}

export function can(role: AdminRole, permission: Permission | "admin"): boolean {
  if (role.type === "admin") return true;
  if (permission === "admin") return false;
  return (role.type === "agent" ? AGENT_PERMISSIONS : role.permissions).includes(permission);
}

/** The signed-in staff member if they hold `permission`, otherwise null. */
export async function requireStaff(permission: Permission | "admin"): Promise<AdminRole | null> {
  const role = await getAdminRole();
  return role && !role.mfa.setupRequired && can(role, permission) ? role : null;
}

export const denied = () => NextResponse.json({ error: "not_authorized" }, { status: 403 });

// Whether a staff member may act on one case: agents only on cases assigned
// to them. The route has already checked the permission itself.
export async function canAccessCase(role: AdminRole, caseId: string): Promise<boolean> {
  if (role.type !== "agent") return true;
  const admin = createAdminClient();
  const { data } = await admin.from("cases").select("agent_id").eq("id", caseId).maybeSingle();
  return !!data && data.agent_id === role.agentId;
}

// Whether a staff member may see a client's general (not case-linked)
// conversation: an agent only if that client has a case assigned to them.
export async function canAccessClient(role: AdminRole, userId: string): Promise<boolean> {
  if (role.type !== "agent") return true;
  const admin = createAdminClient();
  const { count } = await admin
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("agent_id", role.agentId);
  return (count ?? 0) > 0;
}
