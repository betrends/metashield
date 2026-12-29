"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthLayout } from "@/components/portal/AuthCard";
import { BrandLoader } from "@/components/BrandLoader";
import { Bell, type BellItem } from "@/components/dash/Bell";
import { DashShell, type NavGroup } from "@/components/dash/DashShell";
import { AskAIBar } from "@/components/portal/AskAIBar";
import { ContactSupportMenu } from "@/components/portal/ContactSupportMenu";
import { EmergencyModal } from "@/components/portal/EmergencyModal";
import { PaymentProblems, type Problem } from "@/components/portal/PaymentProblems";
import { Icon } from "@/components/site/Icon";
import { markTeamMessagesRead } from "@/lib/portal/data";
import { fetchSubscription } from "@/lib/portal/subscriptions";
import { createClient } from "@/lib/supabase/client";

type Session = { id: string; name: string; email: string };
type Feed = {
  items: { id: string; type: "notice" | "message"; severity: string; title: string; body: string; href: string | null; read: boolean; at: string }[];
  unread: number;
  problems: Problem[];
  notice: string;
};

const SIGNED_OUT = ["/portal/login", "/portal/forgot-password", "/portal/reset-password"];
// Any paid package that hasn't ended includes the emergency button.
const EMERGENCY_PLANS = ["watch", "elite", "biz", "annual", "lifetime", "basic", "professional", "business", "one_time"];

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function PortalShell({ children }: { children: React.ReactNode }) {
  const signedOut = SIGNED_OUT.includes(usePathname());
  return signedOut ? <AuthLayout>{children}</AuthLayout> : <SignedIn>{children}</SignedIn>;
}

function SignedIn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [emergency, setEmergency] = useState<{ available: boolean; open: boolean }>({ available: false, open: false });
  const [isStaff, setIsStaff] = useState(false);
  const [feed, setFeed] = useState<Feed | null>(null);

  // src/proxy.ts already sends signed-out people to log in; this covers a
  // session that ends while the page is open.
  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const {
          data: { user },
        } = await createClient().auth.getUser();
        if (cancelled) return;
        if (user) {
          setSession({
            id: user.id,
            name: (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "Client",
            email: user.email ?? "",
          });
          return;
        }
      } catch {
        // Not configured: the log-in page explains.
      }
      if (!cancelled) router.replace(`/portal/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
    check();
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  const userId = session?.id;
  useEffect(() => {
    if (!userId) return;
    fetchSubscription()
      .then((sub) => setEmergency((e) => ({ ...e, available: !!sub && sub.status === "active" && EMERGENCY_PLANS.includes(sub.planId) })))
      .catch(() => {});
    fetch("/api/admin/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setIsStaff(!!d?.role))
      .catch(() => {});
  }, [userId]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/notifications", { cache: "no-store" });
      if (res.ok) setFeed(await res.json());
    } catch {
      // The bell keeps what it has.
    }
  }, []);

  // New messages arrive live; everything else is checked once a minute and
  // whenever the client comes back to the tab.
  useEffect(() => {
    if (!userId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const visible = () => document.visibilityState === "visible" && void load();
    const timer = window.setInterval(visible, 60_000);
    document.addEventListener("visibilitychange", visible);
    const supabase = createClient();
    const channel = supabase.channel(`portal:${userId}`);
    for (const table of ["messages", "notifications"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `user_id=eq.${userId}` }, () => void load());
    }
    channel.subscribe();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      void supabase.removeChannel(channel);
    };
  }, [userId, load, pathname]);

  if (!session) {
    return (
      <div className="dash grid place-items-center">
        <BrandLoader size="page" label="Loading your dashboard…" />
      </div>
    );
  }

  const unreadMessages = feed?.items.filter((i) => i.type === "message" && !i.read).length ?? 0;
  const problems = feed?.problems ?? [];
  const groups: NavGroup[] = [
    {
      items: [
        { label: "Overview", href: "/portal", icon: "grid" },
        { label: "My accounts", href: "/portal/accounts", icon: "shield" },
        { label: "Messages", href: "/portal/messages", icon: "chat", count: unreadMessages },
        { label: "Recovery cases", href: "/portal/cases", icon: "file" },
        { label: "Documents", href: "/portal/documents", icon: "policy" },
      ],
    },
    {
      title: "Protection",
      items: [
        { label: "Checklist", href: "/portal/checklist", icon: "list" },
        { label: "Health checks", href: "/portal/health-checks", icon: "history" },
        { label: "Share your badge", href: "/portal/badge", icon: "award" },
        { label: "AI assistant", href: "/portal/assistant", icon: "sparkles" },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Package", href: "/portal/billing", icon: "card", count: problems.length },
        { label: "Settings", href: "/portal/settings", icon: "settings" },
      ],
    },
  ];
  const bell: BellItem[] = [
    ...problems.map((p) => ({ id: p.id, icon: "alert" as const, tone: "alert" as const, title: p.title, body: p.body, href: p.href })),
    ...(feed?.items ?? []).map((i) => ({
      id: i.id,
      icon: i.type === "message" ? ("chat" as const) : i.severity === "success" ? ("check" as const) : i.severity === "critical" ? ("alert" as const) : ("bell" as const),
      tone: i.severity === "success" ? ("good" as const) : i.severity === "critical" ? ("alert" as const) : undefined,
      title: i.title,
      body: i.body,
      when: when(i.at),
      href: i.href,
      unread: !i.read,
    })),
  ];

  return (
    <>
      <DashShell
        home="/portal"
        label="Your dashboard"
        groups={groups}
        tabs={[
          { label: "Overview", short: "Home", href: "/portal", icon: "home" },
          { label: "My accounts", short: "Accounts", href: "/portal/accounts", icon: "shield" },
          { label: "Messages", href: "/portal/messages", icon: "chat", count: unreadMessages },
          { label: "Package", href: "/portal/billing", icon: "card", count: problems.length },
        ]}
        person={{ name: session.name, detail: session.email }}
        top={{
          left: <AskAIBar />,
          right: (
            <Bell
              items={bell}
              count={(feed?.unread ?? 0) + problems.length}
              empty="Nothing new. We'll tell you here when something needs you."
              footer={{ label: "Open messages", href: "/portal/messages" }}
              onOpen={async () => {
                await Promise.allSettled([fetch("/api/portal/notifications", { method: "PATCH" }), markTeamMessagesRead()]);
                setFeed((f) => (f ? { ...f, unread: 0 } : f));
              }}
            />
          ),
        }}
        sidebarExtra={
          <ContactSupportMenu />
        }
        pinned={
            emergency.available ? (
              <button type="button" onClick={() => setEmergency((e) => ({ ...e, open: true }))} className="btn btn-signal btn-sm w-full">
                <Icon name="alert" className="h-4.5 w-4.5" />
                Emergency
              </button>
            ) : null
        }
        banner={
          <>
            {feed?.notice ? (
              <p className="mb-6 flex gap-3 rounded-2xl bg-brand-100 px-5 py-4 text-ink-900">
                <Icon name="info" className="mt-0.5 h-5 w-5 text-brand-700" />
                {feed.notice}
              </p>
            ) : null}
            <PaymentProblems problems={problems} />
          </>
        }
        exits={[...(isStaff ? [{ label: "Team dashboard", href: "/admin" }] : []), { label: "Back to website", href: "/" }]}
        onLogout={async () => {
          await createClient()
            .auth.signOut({ scope: "local" })
            .catch(() => {});
          router.push("/portal/login");
        }}
      >
        {children}
      </DashShell>
      {emergency.open ? <EmergencyModal onClose={() => setEmergency((e) => ({ ...e, open: false }))} /> : null}
    </>
  );
}
