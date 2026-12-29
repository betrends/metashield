"use client";

// The team: agents work on the cases given to them; support users only get
// the areas ticked here. The server checks every one of these again.

import { useCallback, useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { Notice } from "@/components/portal/AuthCard";
import { Icon } from "@/components/site/Icon";
import { DEFAULT_SUPPORT_PERMISSIONS, SUPPORT_PERMISSIONS, type Permission } from "@/lib/admin/permissions";

type Member = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  active: boolean;
  role: "agent" | "support";
  permissions: Permission[];
  resolvedCount: number;
  inProgressCount: number;
  totalCount: number;
  successRate: number;
};
type Invite = { name: string; link: string | null; emailed: boolean; existing: boolean };

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  const data = await res?.json().catch(() => ({}));
  return { ok: !!res?.ok, data: data ?? {}, message: (data?.message as string | undefined) ?? "That didn't work. Please try again." };
}

function PermissionPicker({ value, onChange }: { value: Permission[]; onChange: (v: Permission[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium text-ink-900">What they can do</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {SUPPORT_PERMISSIONS.map((p) => (
          <label key={p.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
            <input
              type="checkbox"
              className="mt-1 h-4.5 w-4.5 shrink-0 accent-brand-600"
              checked={value.includes(p.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))}
            />
            <span>
              <span className="block font-medium text-ink-900">{p.label}</span>
              <span className="block text-sm text-ink-600">{p.help}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-500">Payments, packages, prices, the team and settings are never open to support users.</p>
    </fieldset>
  );
}

function AddMember({ onDone, onCancel }: { onDone: (i: Invite) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "support" as "support" | "agent" });
  const [permissions, setPermissions] = useState<Permission[]>(DEFAULT_SUPPORT_PERMISSIONS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const roles = [
    { id: "support", title: "Support", help: "Limited access. You choose what they see." },
    { id: "agent", title: "Agent", help: "Handles the recovery cases you give them." },
  ] as const;
  return (
    <form
      className="dash-card mt-6 space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await call("/api/admin/agents", "POST", { ...form, permissions });
        setBusy(false);
        if (r.ok) onDone({ name: form.name, link: r.data.inviteLink, emailed: r.data.emailed, existing: r.data.login !== "created" });
        else setError(r.message);
      }}
    >
      <fieldset>
        <legend className="mb-2 font-medium text-ink-900">Role</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {roles.map((r) => (
            <label key={r.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-200 p-4 has-checked:border-brand-500 has-checked:bg-brand-50">
              <input type="radio" name="role" className="mt-1 h-4.5 w-4.5 accent-brand-600" checked={form.role === r.id} onChange={() => setForm({ ...form, role: r.id })} />
              <span>
                <span className="block font-semibold text-ink-900">{r.title}</span>
                <span className="block text-sm text-ink-600">{r.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["name", "Full name", "text", true],
            ["email", "Email", "email", true],
            ["phone", "Phone (optional)", "tel", false],
          ] as const
        ).map(([key, label, type, required]) => (
          <label key={key} className="block">
            <span className="mb-2 block font-medium text-ink-900">{label}</span>
            <input type={type} required={required} autoComplete="off" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="field" />
          </label>
        ))}
      </div>
      {form.role === "support" ? <PermissionPicker value={permissions} onChange={setPermissions} /> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy || (form.role === "support" && !permissions.length)} className="btn btn-primary">
          {busy ? "Sending…" : "Send invitation"}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-quiet">
          Cancel
        </button>
      </div>
      <p className="!mt-3 text-sm text-ink-500">They get a link to choose their own password, so you never have to share one.</p>
    </form>
  );
}

function InviteBox({ invite, onClose }: { invite: Invite; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="dash-card mt-6 !border-brand-300">
      <div className="flex items-start justify-between gap-4">
        <p className="text-lg font-semibold text-ink-900">
          {invite.existing ? `${invite.name} can log in now` : invite.emailed ? `Invitation sent to ${invite.name}` : `Send ${invite.name} this link`}
        </p>
        <button type="button" onClick={onClose} aria-label="Close" className="dash-icon-button -mt-2 -mr-2">
          <Icon name="close" />
        </button>
      </div>
      <p className="mt-1 text-ink-600">
        {invite.existing
          ? "They already had a MetaShield login, so they use the same password."
          : invite.emailed
            ? "If the email doesn't arrive, send this link yourself. It works once, so only share it with them."
            : "The email couldn't be sent. The link works once, so only share it with them."}
      </p>
      {invite.link ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input readOnly aria-label="Invitation link" value={invite.link} onFocus={(e) => e.target.select()} className="field text-sm" />
          <button
            type="button"
            className="btn btn-primary shrink-0"
            onClick={async () => {
              await navigator.clipboard.writeText(invite.link!).catch(() => {});
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MemberCard({ m, onChanged, onInvite }: { m: Member; onChanged: () => void; onInvite: (i: Invite) => void }) {
  const [panel, setPanel] = useState<null | "access" | "remove">(null);
  const [permissions, setPermissions] = useState(m.permissions);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function act(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const r = await call(url, method, body);
    setBusy(false);
    if (!r.ok) setError(r.message);
    return r.ok ? r.data : null;
  }
  const base = `/api/admin/agents/${m.id}`;
  return (
    <li className={`dash-card ${m.active ? "" : "opacity-75"}`}>
      <div className="flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800">{m.name[0]?.toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold text-ink-900">
            {m.name}
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${m.role === "support" ? "bg-signal-100 text-signal-600" : "bg-brand-100 text-brand-700"}`}>
              {m.role === "support" ? "Support" : "Agent"}
            </span>
            {m.active ? null : <span className="rounded-full bg-ink-100 px-2.5 py-0.5 text-sm font-medium text-ink-600">Access off</span>}
          </p>
          <p className="truncate text-[0.95rem]">
            <a href={`mailto:${m.email}`} className="hover:text-brand-700">
              {m.email}
            </a>
          </p>
          {m.phone ? <p className="text-sm text-ink-500">{m.phone}</p> : null}
        </div>
      </div>
      <p className="mt-4 border-t border-ink-100 pt-4 text-[0.95rem]">
        {m.role === "support"
          ? SUPPORT_PERMISSIONS.filter((p) => m.permissions.includes(p.id))
              .map((p) => p.label)
              .join(". ") || "No access yet"
          : m.totalCount
            ? `${m.inProgressCount} open, ${m.resolvedCount} resolved of ${m.totalCount} cases (${m.successRate}%)`
            : "No cases yet"}
      </p>

      {panel === "access" ? (
        <div className="mt-5 space-y-4">
          <PermissionPicker value={permissions} onChange={setPermissions} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !permissions.length}
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (await act(base, "PATCH", { permissions })) {
                  setPanel(null);
                  onChanged();
                }
              }}
            >
              {busy ? "Saving…" : "Save access"}
            </button>
            <button type="button" onClick={() => setPanel(null)} className="btn btn-quiet btn-sm">
              Cancel
            </button>
          </div>
        </div>
      ) : panel === "remove" ? (
        <div className="mt-5 space-y-3">
          <p className="text-ink-900">
            Remove {m.name}?{m.inProgressCount ? ` Their ${m.inProgressCount} open case${m.inProgressCount === 1 ? " goes" : "s go"} to another agent.` : ""}
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={busy} className="btn btn-danger btn-sm" onClick={async () => (await act(base, "DELETE")) && onChanged()}>
              {busy ? "Removing…" : "Remove"}
            </button>
            <button type="button" onClick={() => setPanel(null)} className="btn btn-quiet btn-sm">
              Keep
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {m.role === "support" ? (
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setPanel("access")}>
              Change access
            </button>
          ) : null}
          <button type="button" disabled={busy} className="btn btn-quiet btn-sm" onClick={async () => (await act(base, "PATCH", { active: !m.active })) && onChanged()}>
            {m.active ? "Turn access off" : "Turn access on"}
          </button>
          {m.active ? (
            <button
              type="button"
              disabled={busy}
              className="btn btn-quiet btn-sm"
              onClick={async () => {
                const d = await act(`${base}/invite`, "POST");
                if (d) onInvite({ name: m.name, link: d.inviteLink, emailed: d.emailed, existing: false });
              }}
            >
              New password link
            </button>
          ) : null}
          <button type="button" className="btn btn-quiet btn-sm !text-risk-high" onClick={() => setPanel("remove")}>
            Remove
          </button>
        </div>
      )}
      {error ? (
        <div className="mt-4">
          <Notice tone="bad">{error}</Notice>
        </div>
      ) : null}
    </li>
  );
}

export default function TeamPage() {
  const [team, setTeam] = useState<Member[] | null | "failed">(null);
  const [adding, setAdding] = useState(false);
  const [invite, setInvite] = useState<Invite | null>(null);

  const load = useCallback(async () => {
    const r = await call("/api/admin/agents", "GET");
    setTeam(r.ok ? r.data.agents : "failed");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  const showInvite = (i: Invite) => {
    setInvite(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="dash-title">Team and access</h1>
          <p className="mt-1 text-ink-600">Add people, choose what they can see, and switch access off in one tap.</p>
        </div>
        {adding ? null : (
          <button type="button" onClick={() => setAdding(true)} className="btn btn-primary">
            <Icon name="userPlus" className="h-4.5 w-4.5" />
            Add someone
          </button>
        )}
      </div>
      {invite ? <InviteBox key={invite.link} invite={invite} onClose={() => setInvite(null)} /> : null}
      {adding ? (
        <AddMember
          onCancel={() => setAdding(false)}
          onDone={(i) => {
            setAdding(false);
            showInvite(i);
            void load();
          }}
        />
      ) : null}
      <div className="mt-6">
        {team === null ? <BrandLoader label="Loading the team…" /> : null}
        {team === "failed" ? <Notice tone="bad">Couldn&apos;t load the team. Reload the page.</Notice> : null}
        {Array.isArray(team) ? (
          team.length ? (
            <ul className="grid gap-4 xl:grid-cols-2 xl:items-start">
              {team.map((m) => (
                <MemberCard key={`${m.id}${m.active}${m.permissions.join()}`} m={m} onChanged={load} onInvite={showInvite} />
              ))}
            </ul>
          ) : (
            <p className="dash-card py-10 text-center text-ink-600">It&apos;s just you for now.</p>
          )
        ) : null}
      </div>
    </div>
  );
}
