"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { Bell } from "@/components/dash/Bell";
import { DashShell, type NavGroup, type NavItem } from "@/components/dash/DashShell";
import { QuickSearch } from "@/components/admin/QuickSearch";
import { Icon } from "@/components/site/Icon";
import type { AdminRole } from "@/lib/admin/auth";
import type { Permission } from "@/lib/admin/permissions";
import { createClient } from "@/lib/supabase/client";

type Alert = { id: string; label: string; count: number; href: string; urgent: boolean };
type Who = "admin" | "agent" | Permission;
type Item = NavItem & { for: Who[]; alert?: string };

// Who sees what. The server checks the same thing again on every request
// (lib/admin/auth.ts), so this only tidies the menu.
const MENU: { title?: string; items: Item[] }[] = [
  {
    items: [
      { label: "Dashboard", href: "/admin", icon: "grid", for: ["admin"] },
      { label: "Dashboard", href: "/admin/agent-dashboard", icon: "grid", for: ["agent"] },
      { label: "Messages", href: "/admin/messages", icon: "chat", for: ["admin", "agent", "messages.reply"], alert: "messages" },
      { label: "Support tickets", short: "Tickets", href: "/admin/support", icon: "ticket", for: ["admin", "tickets.manage"], alert: "tickets" },
    ],
  },
  {
    title: "Recovery",
    items: [
      { label: "Cases", href: "/admin/cases", icon: "file", for: ["admin", "agent", "cases.view"], alert: "unassigned" },
      { label: "Documents", href: "/admin/documents", icon: "policy", for: ["admin", "agent", "documents.view"], alert: "documents" },
      { label: "Appeals", href: "/admin/appeals", icon: "flag", for: ["admin"] },
    ],
  },
  {
    title: "Clients",
    items: [
      { label: "Clients", href: "/admin/clients", icon: "users", for: ["admin", "clients.view"] },
      { label: "Protected accounts", short: "Accounts", href: "/admin/protected", icon: "shield", for: ["admin", "protection.manage"], alert: "accounts" },
      { label: "Monthly checks", href: "/admin/monthly-checks", icon: "calendar", for: ["admin", "protection.manage"] },
      { label: "Email clients", href: "/admin/broadcast", icon: "send", for: ["admin"] },
    ],
  },
  {
    title: "Money",
    items: [
      { label: "Payments", href: "/admin/payments", icon: "card", for: ["admin"], alert: "receipts" },
      { label: "Packages", href: "/admin/subscriptions", icon: "repeat", for: ["admin"] },
      { label: "Reports", href: "/admin/reports", icon: "chart", for: ["admin"] },
    ],
  },
  {
    title: "Team",
    items: [
      { label: "Team and access", href: "/admin/agents", icon: "headset", for: ["admin"] },
      { label: "Agent view", href: "/admin/agent-dashboard", icon: "eye", for: ["admin"] },
      { label: "Activity", href: "/admin/activity", icon: "history", for: ["admin"] },
      { label: "Settings", href: "/admin/settings", icon: "settings", for: ["admin"] },
      { label: "My sign-in", href: "/admin/security", icon: "lock", for: ["agent", "cases.view", "cases.update", "messages.reply", "tickets.manage", "clients.view", "documents.view", "protection.manage"] },
    ],
  },
];

const RoleContext = createContext<AdminRole | null>(null);
/** The signed-in staff member, inside any /admin page. */
export const useStaffRole = () => useContext(RoleContext);

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AdminRole | null | "loading">("loading");
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const known = role !== "loading" && role ? role : null;
  const allowed = (item: Item) =>
    !!known && item.for.some((w) => (known.type === "support" ? known.permissions.includes(w as Permission) : w === known.type));
  const groups = MENU.map((g) => ({ title: g.title, items: g.items.filter(allowed) })).filter((g) => g.items.length);
  const flat = groups.flatMap((g) => g.items);
  const home = flat[0]?.href ?? "/admin/security";
  const onAllowedPage = flat.some((i) => pathname === i.href || (i.href !== "/admin" && pathname.startsWith(`${i.href}/`)));
  const securityPage = known?.type === "admin" ? "/admin/settings" : "/admin/security";
  // Two-step sign-in is required but not set up: nowhere to go but there.
  const destination = !known ? null : known.mfa.setupRequired ? (pathname === securityPage ? null : securityPage) : onAllowedPage ? null : home;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { role: null }))
      .then((d) => !cancelled && setRole(d.role ?? null))
      .catch(() => !cancelled && setRole(null));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/alerts", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setAlerts((await res.json()).items);
  }, []);
  const signedIn = !!known;
  useEffect(() => {
    if (!signedIn) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const visible = () => document.visibilityState === "visible" && void load();
    const timer = window.setInterval(visible, 60_000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [signedIn, load, pathname]);

  async function logout() {
    await createClient()
      .auth.signOut({ scope: "local" })
      .catch(() => {});
    router.push("/portal/login?next=/admin");
  }

  if (role === "loading" || destination) {
    return (
      <div className="dash grid place-items-center">
        <BrandLoader size="page" label="Loading…" />
      </div>
    );
  }
  if (!known) {
    return (
      <div className="dash grid place-items-center px-4">
        <div className="dash-card max-w-md text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-100 text-brand-800">
            <Icon name="lock" />
          </span>
          <h1 className="t-card mt-4">This account isn&apos;t on the team</h1>
          <p className="mt-2 text-ink-600">Log in with your team email, or ask the admin to add you.</p>
          <button type="button" onClick={logout} className="btn btn-primary mt-6 w-full">
            Switch account
          </button>
          <a href="/portal" className="btn btn-quiet mt-2 w-full">
            Go to my dashboard
          </a>
        </div>
      </div>
    );
  }

  const count = (id?: string) => {
    if (!id) return undefined;
    const n = alerts.filter((a) => a.id === id || (id === "receipts" && a.id === "failed")).reduce((s, a) => s + a.count, 0);
    return n || undefined;
  };
  const withCounts: NavGroup[] = groups.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, count: count(i.alert) })) }));
  const tabOrder = ["/admin", "/admin/agent-dashboard", "/admin/cases", "/admin/messages", "/admin/payments", "/admin/support", "/admin/clients", "/admin/documents", "/admin/protected"];
  const items = withCounts.flatMap((g) => g.items);
  const tabs = tabOrder
    .filter((h) => !(known.type === "admin" && h === "/admin/agent-dashboard"))
    .flatMap((h) => items.find((i) => i.href === h) ?? [])
    .slice(0, 4);
  const title = { admin: "Admin", agent: "Agent", support: "Support team" }[known.type];

  return (
    <RoleContext.Provider value={known}>
      <DashShell
        home={home}
        label={title}
        groups={withCounts}
        tabs={tabs}
        person={{ name: known.type === "admin" ? "Admin" : known.agentName, detail: known.email }}
        top={{
          left: <QuickSearch pages={flat} clients={known.type === "admin" || (known.type === "support" && known.permissions.includes("clients.view"))} />,
          right: (
            <Bell
              count={alerts.reduce((n, a) => n + a.count, 0)}
              empty="All caught up."
              items={alerts.map((a) => ({ id: a.id, icon: a.urgent ? "alert" : "bell", tone: a.urgent ? "alert" : undefined, title: `${a.count} ${a.label.toLowerCase()}`, href: a.href }))}
            />
          ),
        }}
        exits={known.type === "admin" ? [{ label: "Client dashboard", href: "/portal" }, { label: "Website", href: "/" }] : []}
        onLogout={logout}
      >
        {children}
      </DashShell>
    </RoleContext.Provider>
  );
}
