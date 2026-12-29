"use client";

import { useEffect, useState } from "react";
import { PaymentStatusBadge, PaymentSummaryLine } from "@/components/portal/PaymentStatusBadge";
import type { PaymentRecord } from "@/lib/portal/payments";
import { BackLink } from "@/components/BackLink";
import { useParams } from "next/navigation";
import { getPlan, isPlanId, plans, retiredPlans, type AnyPlanId as PlanId } from "@/lib/portal/billing";
import { BrandLoader } from "@/components/BrandLoader";

type Detail = {
  client: { id: string; name: string | null; email: string | null; phone: string | null; joinedAt: string };
  accounts: {
    id: string;
    handle: string;
    platform: string;
    health: number;
    level: "low" | "medium" | "high";
    protectionActive: boolean;
    createdAt: string;
  }[];
  cases: {
    id: string;
    title: string;
    platform: string;
    stage: string;
    paymentStatus: "unpaid" | "pending_review" | "paid" | "failed";
    payment: PaymentRecord;
    feeAmountKobo: number | null;
    agentName: string | null;
    createdAt: string;
  }[];
  subscription: { planId: PlanId; status: string; renewsOn: string | null } | null;
  packageHistory?: PackagePayment[];
};

type PackagePayment = {
  id: string;
  at: string;
  amountKobo: number;
  status: string;
  method: "paystack" | "korapay" | "admin" | "unknown";
  reference: string | null;
  recordedBy: string | null;
  note: string | null;
};

function LevelPill({ level }: { level: "low" | "medium" | "high" }) {
  const styles = {
    low: "bg-risk-low-bg text-risk-low",
    medium: "bg-risk-medium-bg text-risk-medium",
    high: "bg-risk-high-bg text-risk-high",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[level]}`}>
      {level === "low" ? "Healthy" : level === "medium" ? "Review" : "High risk"}
    </span>
  );
}

function formatNaira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString("en-NG")}`;
}

export default function AdminClientDetailPage() {
  const params = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null | "loading" | "unauthorized">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/admin/clients/${params.id}`);
      if (res.status === 403) {
        setDetail("unauthorized");
        return;
      }
      if (!res.ok) {
        setDetail(null);
        return;
      }
      const data = await res.json();
      setDetail(data);
    }
    load();
  }, [params.id, reloadKey]);

  if (detail === "unauthorized") {
    return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;
  }
  if (detail === "loading") {
    return <BrandLoader label="Loading…" />;
  }
  if (detail === null) {
    return (
      <div>
        <BackLink fallback="/admin/clients" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back
        </BackLink>
        <p className="mt-6 text-sm text-ink-400">Client not found.</p>
      </div>
    );
  }

  const { client, accounts, cases, subscription } = detail;

  return (
    <div>
      <BackLink fallback="/admin/clients" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back
        </BackLink>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="dash-title">{client.name || "Unnamed client"}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {client.email}
            {client.phone ? ` · ${client.phone}` : ""}
          </p>
          <ChangeEmail userId={client.id} currentEmail={client.email} onChanged={() => setReloadKey((k) => k + 1)} />
        </div>
        <p className="text-xs text-ink-400">
          Joined{" "}
          {new Date(client.joinedAt).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      {/* Package */}
      <PackageManager
        userId={client.id}
        subscription={subscription}
        history={detail.packageHistory ?? []}
        onChanged={() => setReloadKey((k) => k + 1)}
      />

      {/* Accounts */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-ink-900">Accounts ({accounts.length})</h2>
        {accounts.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">No accounts on file.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {accounts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-[1.25rem] border border-ink-100 bg-surface p-5 "
              >
                <div>
                  <p className="text-sm font-semibold text-ink-900">{a.handle}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{a.platform}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-ink-900">{a.health}/100</span>
                  <LevelPill level={a.level} />
                  {a.protectionActive ? (
                    <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700">
                      Protected
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cases */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-ink-900">Cases ({cases.length})</h2>
        {cases.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">No cases on file.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {cases.map((c) => (
              <div key={c.id} className="rounded-[1.25rem] border border-ink-100 bg-surface p-5 ">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink-900">{c.title}</p>
                  <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-600">
                    {c.stage}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink-500">
                  {c.platform} · Agent: {c.agentName || "—"}
                  {c.feeAmountKobo ? ` · Fee: ${formatNaira(c.feeAmountKobo)}` : ""}
                </p>
                <div className="mt-2">
                  <PaymentStatusBadge payment={c.payment} />
                </div>
                <PaymentSummaryLine payment={c.payment} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Shows the client's MetaShield package and lets the admin switch one on
// after the client pays outside card checkout (WhatsApp / bank transfer).
function PackageManager({
  userId,
  subscription,
  history,
  onChanged,
}: {
  userId: string;
  subscription: Detail["subscription"];
  history: PackagePayment[];
  onChanged: () => void;
}) {
  const [planId, setPlanId] = useState<string>("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const current = subscription ? getPlan(subscription.planId) : null;
  const expired = !!subscription?.renewsOn && new Date(subscription.renewsOn).getTime() < Date.now() - 864e5;
  const freeMonth = subscription?.status === "trial";
  // Packages no longer sold can only be renewed by a client who has one.
  const choices = [...plans, ...retiredPlans.filter((p) => p.id === subscription?.planId)];
  const chosen = choices.find((p) => p.id === planId) ?? null;

  async function send(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/subscriptions/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Couldn't update the package.");
      setMessage({ ok: true, text: success });
      setPlanId("");
      setNote("");
      onChanged();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Couldn't update the package." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 rounded-[1.25rem] border border-ink-100 bg-surface p-6 ">
      <p className="text-xs font-semibold text-ink-500">Package</p>
      {subscription && current ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-ink-900">{current.name}</p>
            <p className="mt-0.5 text-xs text-ink-500">
              {subscription.renewsOn
                ? `${expired ? "Ended" : freeMonth ? "Free trial until" : "Active until"} ${new Date(subscription.renewsOn).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}`
                : "Lifetime — never ends"}
              {isPlanId(subscription.planId) ? "" : " · old plan (no free recovery)"}
              {freeMonth ? " · not paid yet (no free recovery until they pay)" : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                expired ? "bg-ink-100 text-ink-500" : freeMonth ? "bg-risk-low-bg text-risk-low" : "bg-risk-low-bg text-risk-low"
              }`}
            >
              {expired ? "Ended" : freeMonth ? "Free trial" : "Active"}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Switch off ${current.name} for this client?`)) void send({ action: "end" }, "Package switched off.");
              }}
              className="text-xs font-semibold text-ink-400 hover:text-risk-high disabled:opacity-50"
            >
              Switch off
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-ink-500">No active package.</p>
      )}

      <div className="mt-5 border-t border-ink-100 pt-5">
        <p className="text-sm font-semibold text-ink-900">{subscription ? "Change or renew package" : "Activate a package"}</p>
        <p className="mt-0.5 text-xs text-ink-500">
          Use this after the client has paid you (WhatsApp / bank transfer). It records the payment and emails the client.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            className="rounded-lg border border-ink-200 bg-surface px-3 py-2 text-sm text-ink-900 outline-none focus:border-brand-500 sm:w-64"
          >
            <option value="">Choose package…</option>
            {choices.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.price}
                {p.period === "lifetime" ? " one-time" : p.priceSuffix}
              </option>
            ))}
          </select>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Payment note, e.g. bank reference (optional)"
            className="min-w-0 flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
          <button
            type="button"
            disabled={!chosen || busy}
            onClick={() => {
              if (!chosen) return;
              if (window.confirm(`Activate ${chosen.name} (${chosen.price}) for this client and record the payment?`)) {
                void send({ planId: chosen.id, note }, `${chosen.name} is now active.`);
              }
            }}
            className="rounded-lg bg-brand-400 px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-300 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Activate"}
          </button>
        </div>
        {message ? (
          <p className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${message.ok ? "bg-risk-low-bg text-risk-low" : "bg-risk-high-bg text-risk-high"}`}>
            {message.text}
          </p>
        ) : null}
      </div>

      <PackageHistory items={history} />
    </div>
  );
}

// Every time this client's package was paid for or switched on, newest first.
function PackageHistory({ items }: { items: PackagePayment[] }) {
  return (
    <div className="mt-5 border-t border-ink-100 pt-5">
      <p className="text-sm font-semibold text-ink-900">Package history</p>
      <p className="mt-0.5 text-xs text-ink-500">
        Each time the package was paid for or switched on. &ldquo;Switched on by&rdquo; means an admin did it by hand: check you
        received that payment.
      </p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-ink-400">Nothing yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-100">
          {items.map((p) => (
            <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-ink-900">
                  {p.method === "paystack"
                    ? "Paid online (Paystack)"
                    : p.method === "korapay"
                      ? "Paid online (Korapay)"
                      : p.method === "admin"
                        ? `Switched on by ${p.recordedBy}`
                        : "Older record: no payment details saved"}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {new Date(p.at).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Africa/Lagos",
                  })}
                  {p.reference ? ` · ref ${p.reference}` : ""}
                  {p.note ? ` · "${p.note}"` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-semibold text-ink-900">{formatNaira(p.amountKobo)}</span>
                {p.status !== "paid" ? (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-500">{p.status}</span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Change the email a client signs in with (e.g. they lost the old inbox),
// then email them a link to set a new password.
function ChangeEmail({ userId, currentEmail, onChanged }: { userId: string; currentEmail: string | null; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sendReset, setSendReset] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    if (!window.confirm(`Change this client's login email from ${currentEmail ?? "—"} to ${email.trim()}?\n\nOnly do this after confirming it's really them.`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/clients/${userId}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), sendReset }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; email?: string; resetSent?: boolean };
      if (!res.ok) {
        setMsg({ ok: false, text: body.error ?? "Couldn't change the email." });
        return;
      }
      setMsg({
        ok: true,
        text: `Login email changed to ${body.email}.${sendReset ? (body.resetSent ? " A password reset link was sent there." : " The reset email couldn't be sent: ask them to use Forgot password.") : ""}`,
      });
      setEmail("");
      setOpen(false);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-brand-700 hover:text-brand-800">
          Change login email
        </button>
      ) : (
        <div className="mt-1 max-w-md rounded-xl border border-ink-200 bg-surface p-4">
          <p className="text-sm font-semibold text-ink-900">Change login email</p>
          <p className="mt-0.5 text-xs text-ink-500">
            For a client who lost access to their email. Confirm it&apos;s really them first (phone number on file, payment details).
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="new@email.com"
            className="mt-3 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
          <label className="mt-3 flex items-center gap-2 text-xs text-ink-600">
            <input type="checkbox" checked={sendReset} onChange={(e) => setSendReset(e.target.checked)} />
            Email them a link to set a new password
          </label>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy || !email.trim()}
              onClick={save}
              className="rounded-full bg-brand-400 px-4 py-1.5 text-xs font-semibold text-on-brand hover:bg-brand-300 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Change email"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-500 hover:bg-ink-50">
              Cancel
            </button>
          </div>
        </div>
      )}
      {msg ? (
        <p className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium ${msg.ok ? "bg-risk-low-bg text-risk-low" : "bg-risk-high-bg text-risk-high"}`}>{msg.text}</p>
      ) : null}
    </div>
  );
}
