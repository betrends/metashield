"use client";

import { useEffect, useState } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { SecuritySettings } from "@/components/dash/SecuritySettings";
import { Toggle } from "@/components/dash/Toggle";
import { Notice } from "@/components/portal/AuthCard";
import { createClient } from "@/lib/supabase/client";

type Result = { tone: "good" | "bad"; text: string } | null;

export default function PortalSettingsPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Result>(null);
  const [tips, setTips] = useState<boolean | null>(null);
  const [tipsError, setTipsError] = useState(false);
  const [deletion, setDeletion] = useState<"idle" | "ask" | "busy" | "sent" | "failed">("idle");

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        setName((user?.user_metadata?.full_name as string | undefined) ?? "");
        setPhone((user?.user_metadata?.phone as string | undefined) ?? "");
        setEmail(user?.email ?? "");
      });
    fetch("/api/account/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setTips(d.tips))
      .catch(() => {});
  }, []);

  if (email === null) return <BrandLoader size="page" label="Loading your settings…" />;

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="dash-title">Settings</h1>

      <section className="dash-card">
        <h2 className="text-lg font-semibold text-ink-900">Your details</h2>
        <form
          className="mt-5 space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            setProfile(null);
            const res = await fetch("/api/account/profile", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, phone }),
            }).catch(() => null);
            const data = await res?.json().catch(() => ({}));
            setProfile(res?.ok ? { tone: "good", text: "Saved." } : { tone: "bad", text: data?.message ?? "Couldn't save. Please try again." });
            setSaving(false);
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block font-medium text-ink-900">Full name</span>
              <input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="mb-2 block font-medium text-ink-900">WhatsApp number</span>
              <input type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" placeholder="+234 800 000 0000" />
            </label>
          </div>
          <p>
            <span className="block font-medium text-ink-900">Email</span>
            <span className="break-words">{email}</span>
            <span className="mt-0.5 block text-sm text-ink-500">Need to change it? Message us, so we can check it&apos;s really you.</span>
          </p>
          {profile ? <Notice tone={profile.tone}>{profile.text}</Notice> : null}
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving…" : "Save details"}
          </button>
        </form>
      </section>

      <SecuritySettings />

      <section className="dash-card">
        <h2 className="text-lg font-semibold text-ink-900">Emails</h2>
        <div className="mt-1 divide-y divide-ink-100">
          <Toggle label="Payments, cases and security" help="Always on, so you never miss something important." checked disabled onChange={() => {}} />
          <Toggle
            label="Tips and offers"
            help="Now and then: advice on staying safe, and package news."
            checked={tips ?? false}
            disabled={tips === null}
            onChange={async (v) => {
              setTips(v);
              setTipsError(false);
              const res = await fetch("/api/account/preferences", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tips: v }),
              }).catch(() => null);
              if (!res?.ok) {
                setTips(!v);
                setTipsError(true);
              }
            }}
          />
        </div>
        {tipsError ? <Notice tone="bad">Couldn&apos;t save that. Please try again.</Notice> : null}
      </section>

      <section className="dash-card">
        <h2 className="text-lg font-semibold text-ink-900">Delete your account</h2>
        <p className="mt-1.5 max-w-xl text-ink-600">We remove your account, documents and messages. Protection stops, and it can&apos;t be undone.</p>
        {deletion === "sent" ? (
          <div className="mt-4">
            <Notice tone="good">Request sent. Our team will email you to confirm before deleting anything.</Notice>
          </div>
        ) : deletion === "ask" || deletion === "busy" ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={deletion === "busy"}
              className="btn btn-danger"
              onClick={async () => {
                setDeletion("busy");
                const res = await fetch("/api/account/delete-request", { method: "POST" }).catch(() => null);
                setDeletion(res?.ok ? "sent" : "failed");
              }}
            >
              {deletion === "busy" ? "Sending…" : "Yes, ask for deletion"}
            </button>
            <button type="button" onClick={() => setDeletion("idle")} className="btn btn-quiet">
              Keep my account
            </button>
          </div>
        ) : (
          <>
            {deletion === "failed" ? (
              <div className="mt-4">
                <Notice tone="bad">Couldn&apos;t send it. Please try again, or message us.</Notice>
              </div>
            ) : null}
            <button type="button" onClick={() => setDeletion("ask")} className="btn btn-quiet mt-5">
              Request deletion
            </button>
          </>
        )}
      </section>
    </div>
  );
}
