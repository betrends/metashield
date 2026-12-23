// Daily job (Vercel Cron, see vercel.json). Safe to run more than once:
//  1. Overdue final balances — post one reminder in the case chat and
//     email the client and the team, once per case (de-duplicated).
//  2. Follow-ups — an email 24 hours later to people who left "email me"
//     ticked on the recovery eligibility check (recovery email) or the
//     account health check (packages email), then one last reminder 3 days
//     after that if they still haven't acted. Never more than two. Skips
//     unsubscribed addresses, people who already became clients (a case or
//     an active package) and addresses already emailed for another form.
//     Every outcome is logged on the submission (followup_status, with "_2"
//     for the last reminder / followup_sent_at / followup_error).
//  3. Package renewal reminders — an email 3 days before a package's end
//     date and one the morning after it ends, each with a "Renew now" button
//     straight to card payment. Once per package period (package_reminders).
//  4. Unfinished card payments — checkouts started in the last 2 days that
//     weren't paid (declined, or the page was closed): ask Paystack what
//     happened and email the client once with a "Try again" button
//     (payment_attempts, migration 026). Skips anyone who paid since.
//  5. Monthly compliance checks — on each client's package date, one email
//     listing the protected accounts whose check is due; 7 days later one
//     reminder if it still isn't done (it shows Overdue after 14 days).
//     Once each per account per month (monthly_checks, migration 027).

import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { sendCaseUpdateEmail } from "@/lib/email/case-update";
import { sendStaffAlert } from "@/lib/email/staff-alert";
import {
  addAccountReminderEmail,
  addAccountReminderSubject,
  eligibilityFollowupEmail,
  monthlyCheckEmail,
  eligibilityFollowupSubject,
  packageEndedEmail,
  packageRenewalEmail,
  protectionFollowupEmail,
  protectionFollowupSubject,
} from "@/lib/email-templates";
import { getPlan, isPlanId } from "@/lib/portal/billing";
import { activePackageFor } from "@/lib/server/packages";
import { formatNaira } from "@/lib/portal/case-fees";
import { PAYMENT_COLUMNS, pickPaymentRecord, summarizePayment } from "@/lib/portal/payments";
import { postCaseMessage } from "@/lib/server/case-events";
import { unsubscribeUrl } from "@/lib/server/unsubscribe";
import { senderFrom } from "@/lib/server/sender";
import { paystackEnabled, verifyPaystackTransaction } from "@/lib/server/paystack";
import { markPaymentAttempt, notifyPaymentNotCompleted } from "@/lib/server/payment-attempts";
import { loadMonthlyChecks, type AccountCheck } from "@/lib/server/monthly-checks";
import { OVERDUE_AFTER_DAYS, REMINDER_AFTER_DAYS, addDays, prettyDate } from "@/lib/portal/monthly-checks";
import { displayHandle } from "@/lib/portal/profile-links";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const result = {
    overdueReminders: 0,
    followups: { sent: 0, skipped: 0, failed: 0 },
    renewals: { sent: 0, skipped: 0, failed: 0 },
    unfinishedPayments: { emailed: 0, paid: 0, pending: 0 },
    monthlyChecks: { due: 0, reminders: 0, failed: 0 },
    addAccountReminders: { sent: 0, failed: 0 },
  };

  // ── 1. Overdue balances ────────────────────────────────────────────
  const nowIso = new Date().toISOString();
  const { data: overdue, error: overdueError } = await admin
    .from("cases")
    .select(`id, user_id, title, agent_name, agent_email, ${PAYMENT_COLUMNS}`)
    .in("balance_status", ["due", "failed"])
    .lt("balance_due_at", nowIso)
    .is("cancelled_at", null)
    .limit(100);
  if (overdueError) console.error("[cron] overdue query failed:", overdueError);
  for (const c of overdue ?? []) {
    const p = summarizePayment(pickPaymentRecord(c));
    const balance = formatNaira(p.balanceKobo);
    const deadline = p.balanceDueAt
      ? new Date(p.balanceDueAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + " (WAT)"
      : "the deadline";
    const created = await postCaseMessage(admin, {
      userId: c.user_id,
      caseId: c.id,
      authorName: c.agent_name || "MetaShield",
      kind: "system",
      dedupeKey: `balance_overdue:${c.id}`,
      body: `Reminder: your final balance of ${balance} was due by ${deadline}. Please pay by bank transfer and upload the receipt from your case page.`,
    });
    if (!created) continue; // already reminded
    result.overdueReminders++;
    const { data: u } = await admin.auth.admin.getUserById(c.user_id);
    if (u?.user?.email) {
      await sendCaseUpdateEmail({
        to: u.user.email,
        kind: "balance_overdue",
        clientName: (u.user.user_metadata?.full_name as string | undefined) || "there",
        caseTitle: c.title,
        balance,
        deadline,
      });
    }
    await sendStaffAlert({
      subject: `Balance overdue: ${c.title}`,
      lines: [`The final balance of ${balance} was due by ${deadline} and hasn't been verified.`],
      link: `/admin/cases/${c.id}`,
      to: [c.agent_email],
    });
  }

  // ── 2. Follow-ups (eligibility check + account health check) ──────
  // First email 24h after the form; a second, last reminder 3 days after
  // the first for people who still haven't acted. Nothing after that.
  const [{ data: firsts, error: subsError }, { data: finals, error: finalsError }] = await Promise.all([
    admin
      .from("contact_submissions")
      .select("id, source, name, email, metadata, created_at")
      .in("source", ["recovery_eligibility", "health_check"])
      .eq("email_consent", true)
      .is("followup_status", null)
      .lt("created_at", new Date(Date.now() - DAY).toISOString())
      .gt("created_at", new Date(Date.now() - 14 * DAY).toISOString())
      .order("created_at", { ascending: true })
      .limit(50),
    admin
      .from("contact_submissions")
      .select("id, source, name, email, metadata, created_at")
      .in("source", ["recovery_eligibility", "health_check"])
      .eq("email_consent", true)
      .eq("followup_status", "sent")
      .lt("followup_sent_at", new Date(Date.now() - 3 * DAY + 60 * 60 * 1000).toISOString()) // ~3 days (1h slack for cron timing)
      .gt("followup_sent_at", new Date(Date.now() - 10 * DAY).toISOString())
      .order("followup_sent_at", { ascending: true })
      .limit(50),
  ]);
  if (subsError) console.error("[cron] follow-up query failed:", subsError);
  if (finalsError) console.error("[cron] last-reminder query failed:", finalsError);

  const resendKey = process.env.RESEND_API_KEY;
  const queue = [
    ...(firsts ?? []).map((s) => ({ s, final: false })),
    ...(finals ?? []).map((s) => ({ s, final: true })),
  ];
  for (const { s, final } of queue) {
    const email = String(s.email ?? "").trim().toLowerCase();
    const sfx = final ? "_2" : "";
    // Claim the row first so overlapping runs can't both send.
    const claim = admin.from("contact_submissions").update({ followup_status: `sending${sfx}` }).eq("id", s.id);
    const { data: claimed } = await (final ? claim.eq("followup_status", "sent") : claim.is("followup_status", null))
      .select("id")
      .maybeSingle();
    if (!claimed) continue;

    const finish = (status: string, extra: Record<string, unknown> = {}) =>
      admin.from("contact_submissions").update({ followup_status: `${status}${sfx}`, ...extra }).eq("id", s.id);

    if (!email.includes("@")) {
      await finish("skipped_no_email");
      result.followups.skipped++;
      continue;
    }
    // Another of this person's forms was emailed recently (30 days for the
    // first email, 3 days for the last reminder) — don't double up.
    const recentQuery = admin
      .from("contact_submissions")
      .select("id")
      .ilike("email", email)
      .neq("id", s.id)
      .not("followup_sent_at", "is", null)
      .gt("followup_sent_at", new Date(Date.now() - (final ? 3 : 30) * DAY).toISOString())
      .limit(1);
    const [{ data: unsub }, { data: recent }, { data: profile }] = await Promise.all([
      admin.from("email_unsubscribes").select("email").eq("email", email).maybeSingle(),
      recentQuery,
      admin.from("profiles").select("id").ilike("email", email).maybeSingle(),
    ]);
    if (unsub) {
      await finish("skipped_unsubscribed");
      result.followups.skipped++;
      continue;
    }
    if ((recent ?? []).length > 0) {
      await finish("skipped_duplicate");
      result.followups.skipped++;
      continue;
    }
    const isHealthCheck = s.source === "health_check";
    if (profile) {
      // Already a client: has an active package, or (for recovery) a case.
      const [pkg, { count }] = await Promise.all([
        activePackageFor(admin, profile.id as string),
        isHealthCheck
          ? Promise.resolve({ count: 0 })
          : admin.from("cases").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
      ]);
      if (pkg || (count ?? 0) > 0) {
        await finish("skipped_converted");
        result.followups.skipped++;
        continue;
      }
    }
    if (!resendKey) {
      await finish("failed", { followup_error: "RESEND_API_KEY not configured" });
      result.followups.failed++;
      continue;
    }
    const meta = (s.metadata ?? {}) as Record<string, unknown>;
    const name = String(s.name ?? "");
    const platform = typeof meta.platform === "string" ? meta.platform : null;
    const handle = typeof meta.handle === "string" ? meta.handle : null;
    const riskLevel = typeof meta.riskLevel === "string" ? meta.riskLevel : null;
    try {
      const { error } = await new Resend(resendKey).emails.send({
        from: senderFrom(),
        to: email,
        subject: isHealthCheck
          ? protectionFollowupSubject({ name, handle, riskLevel, final })
          : eligibilityFollowupSubject({ name, platform, final }),
        html: isHealthCheck
          ? protectionFollowupEmail({ name, platform, handle, riskLevel, unsubscribeUrl: unsubscribeUrl(email), final })
          : eligibilityFollowupEmail({
              name,
              platform,
              issue: typeof meta.issue === "string" ? meta.issue : null,
              unsubscribeUrl: unsubscribeUrl(email),
              final,
            }),
        headers: { "List-Unsubscribe": `<${unsubscribeUrl(email)}>` },
      });
      if (error) throw new Error(typeof error === "object" ? JSON.stringify(error) : String(error));
      await finish("sent", { followup_sent_at: new Date().toISOString(), followup_error: null });
      result.followups.sent++;
    } catch (err) {
      console.error("[cron] follow-up send failed:", err);
      await finish("failed", { followup_error: String(err).slice(0, 500) });
      result.followups.failed++;
    }
  }

  // ── 3. Package renewal reminders ──────────────────────────────────
  const now = Date.now();
  const { data: packages, error: pkgError } = await admin
    .from("subscriptions")
    .select("id, user_id, plan_id, renews_on, status")
    .in("status", ["active", "trial"]) // trial = free first month
    .not("renews_on", "is", null)
    .lt("renews_on", new Date(now + 4 * DAY).toISOString())
    .gt("renews_on", new Date(now - 3 * DAY).toISOString())
    .limit(200);
  if (pkgError) console.error("[cron] renewal query failed:", pkgError);

  const portalUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  for (const p of packages ?? []) {
    if (!isPlanId(p.plan_id)) continue; // old plans: no reminders
    // A package is valid through the whole of its end date (lastDay).
    const lastDay = new Date(String(p.renews_on).slice(0, 10) + "T00:00:00Z").getTime();
    const endsAt = lastDay + DAY;
    // From 3 days before the end date (e.g. ends 10 Nov → reminder on the
    // morning of 7 Nov) → "ending soon"; the morning after it ends → "ended".
    const kind: "ending_soon" | "ended" | null =
      endsAt <= now ? "ended" : lastDay - now <= 3 * DAY ? "ending_soon" : null;
    if (!kind) continue;
    const periodEnd = String(p.renews_on).slice(0, 10);

    // Paid packages on automatic card renewal don't need a "renew now"
    // reminder: Paystack charges the card the day before the end date. If
    // that charge fails, the client gets the "payment didn't go through"
    // email instead, and the "ended" email still goes out if nothing is paid.
    if (kind === "ending_soon" && p.status === "active") {
      const { data: autopay } = await admin
        .from("paystack_billing")
        .select("auto_renew")
        .eq("user_id", p.user_id)
        .maybeSingle();
      if (autopay?.auto_renew) continue;
    }

    // Claim this reminder first (unique per package period), so it's sent once.
    const { data: claim, error: claimError } = await admin
      .from("package_reminders")
      .insert({ subscription_id: p.id, kind, period_end: periodEnd })
      .select("id")
      .maybeSingle();
    if (claimError || !claim) {
      if (claimError && claimError.code !== "23505") console.error("[cron] renewal claim failed:", claimError);
      continue; // already sent (or being sent)
    }
    const mark = (status: string, error: string | null = null) =>
      admin.from("package_reminders").update({ status, error }).eq("id", claim.id);

    const { data: userData } = await admin.auth.admin.getUserById(p.user_id as string);
    const user = userData?.user;
    if (!user?.email) {
      await mark("skipped", "no email");
      result.renewals.skipped++;
      continue;
    }
    if (!resendKey) {
      await mark("failed", "RESEND_API_KEY not configured");
      result.renewals.failed++;
      continue;
    }
    const plan = getPlan(p.plan_id);
    const freeMonth = p.status === "trial";
    const clientName = (user.user_metadata?.full_name as string | undefined) || "there";
    const renewUrl = `${portalUrl}/portal/billing?plan=${plan.id}&pay=1`;
    // A paid package that ended: the goodbye email, listing their accounts.
    let endedHtml: string | null = null;
    if (kind === "ended" && !freeMonth) {
      const { data: accts } = await admin
        .from("accounts")
        .select("handle, verification")
        .eq("user_id", p.user_id)
        .order("created_at", { ascending: true });
      endedHtml = packageEndedEmail({
        name: clientName,
        planName: plan.name,
        price: plan.price,
        priceSuffix: plan.priceSuffix ?? "",
        endsOn: p.renews_on as string,
        renewUrl,
        accounts: (accts ?? []).filter((a) => a.verification !== "rejected").map((a) => String(a.handle)),
      });
    }
    try {
      const first = clientName === "there" ? "" : clientName.trim().split(/\s+/)[0];
      const { error } = await new Resend(resendKey).emails.send({
        from: senderFrom(),
        to: user.email,
        subject: freeMonth
          ? kind === "ended"
            ? `Your free trial of ${plan.name} has ended — keep your protection`
            : `Your free trial of ${plan.name} ends in 3 days`
          : kind === "ended"
            ? `We're sad to see you go${first ? `, ${first}` : ""} 💔 Your protection has ended`
            : `Your ${plan.name} package ends soon`,
        html: endedHtml ?? packageRenewalEmail({
          name: (user.user_metadata?.full_name as string | undefined) || "there",
          planName: plan.name,
          price: plan.price,
          priceSuffix: plan.priceSuffix ?? "",
          endsOn: p.renews_on as string,
          kind,
          freeMonth,
          renewUrl: `${portalUrl}/portal/billing?plan=${plan.id}&pay=1`,
        }),
      });
      if (error) throw new Error(typeof error === "object" ? JSON.stringify(error) : String(error));
      await mark("sent");
      result.renewals.sent++;
    } catch (err) {
      console.error("[cron] renewal email failed:", err);
      await mark("failed", String(err).slice(0, 500));
      result.renewals.failed++;
    }
  }

  // ── 4. Unfinished card payments ────────────────────────────────────
  if (paystackEnabled()) {
    const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const { data: attempts, error: attemptsError } = await admin
      .from("payment_attempts")
      .select("reference")
      .in("status", ["started", "failed", "abandoned"])
      .is("notified_at", null)
      .gte("created_at", new Date(Date.now() - 2 * DAY).toISOString())
      .lte("created_at", new Date(Date.now() - 30 * 60 * 1000).toISOString())
      .order("created_at", { ascending: true })
      .limit(50);
    if (attemptsError) console.error("[cron] payment attempts query failed (table missing?):", attemptsError.message);
    for (const a of attempts ?? []) {
      const res = await verifyPaystackTransaction(a.reference as string);
      const status = res.data?.status;
      if (status === "success") {
        // Paid; Paystack's notification switches the package on.
        await markPaymentAttempt(admin, a.reference as string, "paid");
        result.unfinishedPayments.paid++;
      } else if (status === "failed" || status === "abandoned" || (res.status === false && /not found/i.test(res.message ?? ""))) {
        const sent = await notifyPaymentNotCompleted(admin, a.reference as string, status === "failed" ? "failed" : "abandoned", site);
        if (sent) result.unfinishedPayments.emailed++;
      } else {
        result.unfinishedPayments.pending++; // still in progress — look again tomorrow
      }
    }
  }

  // ── 5. Monthly compliance checks ──────────────────────────────────
  const monthly = await loadMonthlyChecks(admin).catch((e) => {
    console.error("[cron] monthly checks load failed (migration 027 not run?):", e);
    return { ready: false as const };
  });
  if (monthly.ready) {
    const site = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const nowIso = new Date().toISOString();
    // Claim each account's email first (once per account per month), then
    // send one email per client listing their accounts.
    const groups = new Map<string, { userId: string; kind: "due" | "reminder"; checks: AccountCheck[] }>();
    for (const c of monthly.checks) {
      if (c.state.key !== "due") continue;
      const kind: "due" | "reminder" | null =
        c.state.daysLate < REMINDER_AFTER_DAYS ? (c.row?.notified_at ? null : "due") : c.row?.reminded_at ? null : "reminder";
      if (!kind) continue;
      const column = kind === "due" ? "notified_at" : "reminded_at";
      let claimed = false;
      if (c.row) {
        const { data } = await admin
          .from("monthly_checks")
          .update({ [column]: nowIso })
          .eq("id", c.row.id)
          .is(column, null)
          .is("submitted_at", null)
          .select("id")
          .maybeSingle();
        claimed = !!data;
      } else {
        const { data, error } = await admin
          .from("monthly_checks")
          .insert({ account_id: c.accountId, user_id: c.userId, due_on: c.dueOn, [column]: nowIso })
          .select("id")
          .maybeSingle();
        if (error && error.code !== "23505") console.error("[cron] monthly check claim failed:", error.message);
        claimed = !!data;
      }
      if (!claimed) continue;
      const key = `${c.userId}:${kind}`;
      const g = groups.get(key) ?? { userId: c.userId, kind, checks: [] };
      g.checks.push(c);
      groups.set(key, g);
    }
    for (const g of groups.values()) {
      const { data: userData } = await admin.auth.admin.getUserById(g.userId);
      const user = userData?.user;
      if (!user?.email || !resendKey) {
        result.monthlyChecks.failed++;
        continue;
      }
      const first = g.checks[0];
      const checkUrl = `${site}/portal/monthly-check`;
      try {
        const { error } = await new Resend(resendKey).emails.send({
          from: senderFrom(),
          to: user.email,
          subject: g.kind === "due" ? "Your monthly MetaShield check is due" : "Reminder: your monthly MetaShield check",
          html: monthlyCheckEmail({
            name: (user.user_metadata?.full_name as string | undefined) || "",
            accounts: g.checks.map((c) => `${displayHandle(c.platform, c.handle)} (${c.platform})`),
            kind: g.kind,
            checkUrl,
            overdueOn: prettyDate(addDays(first.dueOn, OVERDUE_AFTER_DAYS)),
          }),
        });
        if (error) throw new Error(error.message);
        if (g.kind === "due") result.monthlyChecks.due++;
        else result.monthlyChecks.reminders++;
      } catch (e) {
        console.error("[cron] monthly check email failed:", e);
        result.monthlyChecks.failed++;
      }
    }
  }

  // ── 6. Paid, but no account added yet ──────────────────────────────
  // Up to three reminders per package period: the first a day after the
  // package started, then every 3 days. Each is claimed in
  // package_reminders first, so it's sent once.
  {
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const today = new Date().toISOString().slice(0, 10);
    const { data: subs, error: subsError } = await admin
      .from("subscriptions")
      .select("id, user_id, plan_id, status, renews_on, created_at")
      .in("status", ["active", "trial"])
      .or(`renews_on.is.null,renews_on.gte.${today}`)
      .lt("created_at", new Date(Date.now() - DAY).toISOString())
      .limit(500);
    if (subsError) console.error("[cron] add-account query failed:", subsError);
    const candidates = subs ?? [];
    const userIds = [...new Set(candidates.map((c) => c.user_id as string))];
    const withAccounts = new Set<string>();
    for (let i = 0; i < userIds.length; i += 200) {
      const { data: accts } = await admin.from("accounts").select("user_id").in("user_id", userIds.slice(i, i + 200));
      for (const a of accts ?? []) withAccounts.add(a.user_id as string);
    }
    for (const sub of candidates) {
      if (withAccounts.has(sub.user_id as string) || !isPlanId(sub.plan_id as string)) continue;
      const periodEnd = (sub.renews_on as string | null) ?? "9999-12-31"; // Lifetime has no end date
      const { data: sent } = await admin
        .from("package_reminders")
        .select("kind, created_at")
        .eq("subscription_id", sub.id)
        .eq("period_end", periodEnd)
        .like("kind", "add_account_%")
        .order("created_at", { ascending: false });
      const count = sent?.length ?? 0;
      if (count >= 3) continue;
      if (count && Date.now() - new Date(sent![0].created_at as string).getTime() < 3 * DAY - 60 * 60 * 1000) continue;
      const n = count + 1;
      const { data: claim, error: claimError } = await admin
        .from("package_reminders")
        .insert({ subscription_id: sub.id, kind: `add_account_${n}`, period_end: periodEnd })
        .select("id")
        .maybeSingle();
      if (claimError || !claim) {
        if (claimError && claimError.code !== "23505") console.error("[cron] add-account claim failed:", claimError);
        continue;
      }
      const mark = (status: string, error: string | null = null) =>
        admin.from("package_reminders").update({ status, error }).eq("id", claim.id);
      const { data: u } = await admin.auth.admin.getUserById(sub.user_id as string);
      if (!u?.user?.email) {
        await mark("skipped", "no email");
        continue;
      }
      try {
        const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
          from: senderFrom(),
          to: u.user.email,
          subject: addAccountReminderSubject(n),
          html: addAccountReminderEmail({
            name: (u.user.user_metadata?.full_name as string | undefined) || "",
            planName: getPlan(sub.plan_id as Parameters<typeof getPlan>[0]).name,
            n,
            addUrl: `${siteUrl}/portal/accounts/new`,
          }),
        });
        if (error) throw new Error(error.message);
        await mark("sent");
        result.addAccountReminders.sent++;
      } catch (e) {
        console.error("[cron] add-account email failed:", e);
        await mark("failed", String(e).slice(0, 500));
        result.addAccountReminders.failed++;
      }
    }
  }

  return NextResponse.json({ ok: true, ...result });
}
