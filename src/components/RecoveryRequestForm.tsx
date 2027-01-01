"use client";

// "Start recovery": saves the case, then opens WhatsApp with the person's
// name, username, problem and case number already typed in. If saving fails
// they can still go to WhatsApp with the same details.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { PlatformMark } from "@/components/site/PlatformMark";
import { freeRecoveryApplies, getPlan, isPlanId, packageCovers, type PlanId } from "@/lib/portal/billing";
import { FOLLOWER_RANGES, formatNaira } from "@/lib/portal/case-fees";
import { depositFor } from "@/lib/portal/payments";
import { fetchSubscription } from "@/lib/portal/subscriptions";
import { cleanUsername, feeLine, recoveryFeeKobo, RECOVERY_PLATFORMS, RECOVERY_PROBLEMS, recoveryMessage } from "@/lib/recovery-request";
import { contact, whatsappLink } from "@/lib/site-config";
import { MAX_UPLOAD_BYTES, shrinkImage } from "@/lib/shrink-image";
import { createClient } from "@/lib/supabase/client";

type Shot = { file: File; preview: string };
class UploadError extends Error {}

async function uploadScreenshot(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload-screenshot", { method: "POST", body: form }).catch(() => null);
  const data = res?.ok ? ((await res.json().catch(() => null)) as { path?: string } | null) : null;
  if (!data?.path) throw new UploadError();
  return data.path;
}

type Done = { reference: string; caseId: string | null; whatsappUrl: string };

const label = "mb-2 block font-medium text-ink-900";
const choice =
  "flex h-full cursor-pointer flex-col rounded-2xl border border-ink-200 bg-surface px-4 py-3 transition-colors hover:border-brand-400 has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:ring-4 has-focus-visible:ring-brand-200";

export function RecoveryRequestForm({ framed = true }: { framed?: boolean }) {
  const [me, setMe] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [error, setError] = useState<{ text: string; whatsappUrl?: string } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [planId, setPlanId] = useState<PlanId | null>(null);
  const [picked, setPicked] = useState({ platform: "", problem: "", followers: "" });
  const top = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [shotError, setShotError] = useState("");
  const shotBox = useRef<HTMLDivElement>(null);
  // Kept so a second try doesn't upload the same picture again.
  const uploaded = useRef<{ file: File; path: string } | null>(null);

  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.preview)), [shot]);

  async function pickScreenshot(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return;
    const file = await shrinkImage(picked);
    input.value = "";
    if (!file || file.size > MAX_UPLOAD_BYTES) {
      setShotError("We couldn't open that file. Choose a screenshot or photo.");
      return;
    }
    setShotError("");
    setShot({ file, preview: URL.createObjectURL(file) });
  }

  useEffect(() => {
    try {
      createClient()
        .auth.getSession()
        .then(({ data }) => {
          const u = data.session?.user;
          if (!u) return;
          // A covered recovery is free, so the form needs to know the package.
          fetchSubscription()
            .then((s) => s?.status === "active" && isPlanId(s.planId) && setPlanId(s.planId))
            .catch(() => {});
          setMe({ name: (u.user_metadata?.full_name as string | undefined) ?? "", email: u.email ?? "", phone: (u.user_metadata?.phone as string | undefined) ?? "" });
        });
    } catch {
      // Not configured: treated as signed out.
    }
  }, []);

  const plan = planId ? getPlan(planId) : null;
  const problemLabel = RECOVERY_PROBLEMS.find((p) => p.id === picked.problem)?.label ?? "";
  const inPackage = !!plan && !!picked.platform && packageCovers(plan, picked.platform);
  const free = inPackage && !!problemLabel && freeRecoveryApplies(problemLabel);
  const feeKobo = recoveryFeeKobo(picked.followers);
  const feeText = free ? `Free with ${plan?.name}` : feeKobo ? feeLine(feeKobo) : undefined;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      platform: get("platform"),
      problem: get("problem"),
      username: cleanUsername(get("username")),
      followers: get("followers"),
      name: get("name") || me?.name || "",
      email: get("email"),
      phone: get("phone"),
      details: get("details"),
      website: get("website"),
      terms: f.get("terms") === "on",
    };
    if (!body.platform || !body.problem) {
      setError({ text: "Pick the platform and what happened." });
      top.current?.scrollIntoView({ block: "start" });
      return;
    }
    if (!shot) {
      setShotError("Add a screenshot so we can see the problem.");
      shotBox.current?.scrollIntoView({ block: "center" });
      return;
    }
    setError(null);
    setState("sending");
    try {
      if (uploaded.current?.file !== shot.file) uploaded.current = { file: shot.file, path: await uploadScreenshot(shot.file) };
      const res = await fetch("/api/recovery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, screenshot: uploaded.current.path }) });
      if (res.status === 400) {
        const reason = (await res.json().catch(() => null)) as { error?: string } | null;
        if (reason?.error === "screenshot_missing") {
          uploaded.current = null;
          setShot(null);
          setShotError("Your screenshot didn't arrive. Please add it again.");
          shotBox.current?.scrollIntoView({ block: "center" });
          return;
        }
        setError({ text: "Some details are missing. Check your name, username, email and phone number." });
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Done;
      setDone(data);
      top.current?.scrollIntoView({ block: "start" });
      window.location.assign(data.whatsappUrl);
    } catch (err) {
      const problem = RECOVERY_PROBLEMS.find((p) => p.id === body.problem)?.label ?? body.problem;
      const followers = FOLLOWER_RANGES.find((r) => r.value === body.followers)?.label;
      setError({
        text:
          err instanceof UploadError
            ? "Your screenshot didn't upload. Check your connection and try again, or continue on WhatsApp and send the screenshot there."
            : "We couldn't save your request, but you can still reach us. Your details are already typed in. Please send your screenshot on WhatsApp too.",
        whatsappUrl: whatsappLink(recoveryMessage({ ...body, problem, followers, fee: feeText, email: body.email || me?.email })),
      });
    } finally {
      setState("idle");
    }
  }

  const frame = framed ? "panel p-5 sm:p-8" : "dash-card";

  if (done) {
    return (
      <div ref={top} className={`${frame} scroll-mt-28 text-center`} role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-400 text-on-brand">
          <Icon name="check" className="h-7 w-7" />
        </span>
        <h2 className="t-card mt-5 !text-2xl">Your case is saved</h2>
        <p className="mt-2">Case number</p>
        <p className="t-num mt-1 text-3xl font-medium text-ink-900">#{done.reference}</p>
        <p className="mx-auto mt-4 max-w-sm">WhatsApp should be opening. Press send there so we know it&apos;s you. Your details are already typed in.</p>
        <a href={done.whatsappUrl} className="btn btn-signal mt-6 w-full sm:w-auto">
          <PlatformMark name="whatsapp" className="h-5 w-5" />
          Open WhatsApp
        </a>
        <p className="mt-5">
          {done.caseId ? (
            <Link href={`/portal/cases/${done.caseId}`} className="link">
              See your case
            </Link>
          ) : (
            <>No WhatsApp? Call {contact.phone.replace(/ /g, "\u00a0")}.</>
          )}
        </p>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-28">
      <form
        data-recovery-form
        onSubmit={submit}
        onChange={(e) => {
          const f = new FormData(e.currentTarget);
          const next = { platform: String(f.get("platform") ?? ""), problem: String(f.get("problem") ?? ""), followers: String(f.get("followers") ?? "") };
          setPicked((p) => (p.platform === next.platform && p.problem === next.problem && p.followers === next.followers ? p : next));
        }}
        className={`${frame} space-y-7`}>
        <fieldset>
          <legend className={label}>Which account?</legend>
          <div className="flex flex-wrap gap-2">
            {RECOVERY_PLATFORMS.map((p) => (
              <label key={p} className="cursor-pointer">
                <input type="radio" name="platform" value={p} required className="peer sr-only" />
                <span className="flex min-h-11 items-center rounded-full border border-ink-200 px-4 font-medium text-ink-800 transition-colors peer-checked:border-brand-500 peer-checked:bg-brand-400 peer-checked:text-on-brand peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200 hover:border-brand-400">
                  {p}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={label}>What happened?</legend>
          <div className="grid gap-2 min-[420px]:grid-cols-2">
            {RECOVERY_PROBLEMS.map((p) => (
              <label key={p.id} className={choice}>
                <input type="radio" name="problem" value={p.id} required className="sr-only" />
                <span className="font-semibold text-ink-900">{p.label}</span>
                <span className="text-sm text-ink-500">{p.help}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <label>
            <span className={label}>Username or profile link</span>
            <input name="username" required maxLength={120} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="field" placeholder="@yourname" />
          </label>
          <label>
            <span className={label}>Followers</span>
            <select name="followers" required defaultValue="" className="field">
              <option value="" disabled>
                Choose a range
              </option>
              {FOLLOWER_RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label.replace(" followers", "")}
                </option>
              ))}
            </select>
          </label>
          {me?.name ? null : (
            <label>
              <span className={label}>Your name</span>
              <input name="name" required maxLength={100} autoComplete="name" className="field" />
            </label>
          )}
          <label className={me?.name ? "sm:col-span-2" : ""}>
            <span className={label}>Your WhatsApp number</span>
            <input key={me?.phone ?? ""} defaultValue={me?.phone ?? ""} name="phone" type="tel" required pattern="\+?[0-9 \(\)\-]{7,20}" title="A phone number, like +234 800 000 0000" inputMode="tel" autoComplete="tel" className="field" placeholder="+234 800 000 0000" />
          </label>
          {me ? null : (
            <>
              <label className="sm:col-span-2">
                <span className={label}>Email you can still open</span>
                <input name="email" type="email" required maxLength={254} autoComplete="email" className="field" placeholder="you@example.com" />
              </label>
            </>
          )}
          <label className="sm:col-span-2">
            <span className={label}>
              Anything else? <span className="font-normal text-ink-500">Optional</span>
            </span>
            <textarea name="details" rows={3} maxLength={1500} className="field" placeholder="When it happened, and what the message from the platform said" />
          </label>
        </div>

        <div ref={shotBox}>
          <p className={label}>Screenshot of the problem</p>
          <p id="shot-help" className="-mt-1 mb-3 text-sm text-ink-500">
            Show the message you see when you open or log in to the account. A photo of the screen is fine.
          </p>
          <label
            className={`flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed bg-surface p-4 transition-colors hover:border-brand-400 has-focus-visible:ring-4 has-focus-visible:ring-brand-200 ${
              shotError ? "border-risk-high" : shot ? "border-brand-500" : "border-ink-300"
            }`}
          >
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={pickScreenshot}
              aria-label="Screenshot of the problem"
              aria-describedby="shot-help shot-error"
              aria-invalid={!!shotError}
            />
            {shot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shot.preview} alt="Your screenshot" className="h-20 w-16 shrink-0 rounded-lg border border-ink-200 object-cover" />
            ) : (
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Icon name="upload" className="h-5 w-5" />
              </span>
            )}
            <span>
              <span className="block font-semibold text-ink-900">{shot ? "Screenshot added" : "Add a screenshot"}</span>
              <span className="block text-sm text-ink-500">{shot ? "Tap to change it" : "Required. Tap to choose from your gallery"}</span>
            </span>
          </label>
          <p id="shot-error" aria-live="polite" className={shotError ? "mt-2 text-sm font-medium text-risk-high" : ""}>
            {shotError}
          </p>
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />

        {free ? (
          <div className="rounded-2xl bg-brand-50 p-5" aria-live="polite">
            <p className="font-medium text-ink-900">Recovery fee</p>
            <p className="mt-1 text-2xl font-semibold text-ink-900">Free with {plan?.name}</p>
            <p className="mt-1 text-sm text-ink-600">No fee and no deposit. Meta makes the final decision on every account.</p>
          </div>
        ) : feeKobo ? (
          <div className="rounded-2xl bg-brand-50 p-5" aria-live="polite">
            <p className="font-medium text-ink-900">Recovery fee</p>
            <p className="t-num mt-1 text-3xl font-semibold text-ink-900">{formatNaira(feeKobo)}</p>
            <dl className="mt-4 space-y-2 border-t border-brand-200 pt-4">
              <div className="flex justify-between gap-4">
                <dt>Deposit to start</dt>
                <dd className="t-num font-semibold text-ink-900">{formatNaira(depositFor(feeKobo))}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>After your account is recovered</dt>
                <dd className="t-num font-semibold text-ink-900">{formatNaira(feeKobo - depositFor(feeKobo))}</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-ink-600">
              Nothing to pay on this form. The deposit is non-refundable once paid.
              {inPackage ? " Your package's free recovery doesn't include accounts that are already disabled." : me ? "" : " Have a MetaShield package? Log in first, as your recovery may be free."}
            </p>
          </div>
        ) : null}

        <label className="flex items-start gap-3">
          <input type="checkbox" name="terms" required className="mt-1 h-5 w-5 shrink-0 accent-brand-600" />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="link">
              terms
            </Link>{" "}
            and the fee and refund policy. I won&apos;t use another recovery service while MetaShield works on this.
          </span>
        </label>

        {error ? (
          <div role="alert" className="rounded-2xl bg-risk-high-bg px-4 py-3 text-ink-900">
            <p>{error.text}</p>
            {error.whatsappUrl ? (
              <a href={error.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-signal btn-sm mt-3">
                <PlatformMark name="whatsapp" className="h-4 w-4" />
                Continue on WhatsApp
              </a>
            ) : null}
          </div>
        ) : null}

        <div>
          <button type="submit" disabled={state === "sending"} className="btn btn-primary w-full">
            <PlatformMark name="whatsapp" className="h-5 w-5" />
            {state === "sending" ? "Saving your case…" : "Send and open WhatsApp"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-sm text-ink-500">
            <Icon name="lock" className="h-4 w-4" />
            Never send anyone your password, us included.
          </p>
        </div>
      </form>
    </div>
  );
}
