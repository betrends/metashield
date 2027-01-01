// "Start recovery": saves the case, then hands back a WhatsApp link with the
// person's details and case number typed in, so the team knows who it is.
//   signed in  → a real case in their dashboard
//   signed out → a recovery request under Support tickets

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { sendStaffAlert } from "@/lib/email/staff-alert";
import { FOLLOWER_RANGES, getFollowerRangeLabel } from "@/lib/portal/case-fees";
import { openCase } from "@/lib/server/open-case";
import { clientIp, tooMany, withinLimit } from "@/lib/server/rate-limit";
import { screenshotExists } from "@/lib/server/screenshots";
import { getSettings } from "@/lib/server/settings";
import { cleanUsername, confirmFeeText, feeLine, recoveryFeeKobo, RECOVERY_PLATFORMS, RECOVERY_PROBLEMS, recoveryMessage } from "@/lib/recovery-request";
import { whatsappLink } from "@/lib/site-config";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[ \t]+/g, " ").trim().slice(0, max) : "");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
  // Hidden field that people never see; only bots fill it in.
  if (text(body.website, 10)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const platform = RECOVERY_PLATFORMS.find((p) => p === body.platform);
  const problem = RECOVERY_PROBLEMS.find((p) => p.id === body.problem);
  const username = cleanUsername(text(body.username, 120));
  const name = text(body.name, 100).replace(/\s+/g, " ");
  const email = text(body.email, 254).toLowerCase();
  const phone = text(body.phone, 40);
  const details = text(body.details, 1500);
  const followers = FOLLOWER_RANGES.some((r) => r.value === body.followers) ? (body.followers as string) : "";
  if (!platform || !problem || !username || !name) return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  if (body.terms !== true) return NextResponse.json({ error: "terms_not_accepted" }, { status: 400 });

  const ip = clientIp(request);
  if (!(await withinLimit({ key: `recovery:${ip}`, limit: 6, windowSeconds: 60 * 60 }))) return tooMany();

  const admin = createAdminClient();
  // Every request must come with a screenshot of the problem.
  if (!(await screenshotExists(admin, body.screenshot))) return NextResponse.json({ error: "screenshot_missing" }, { status: 400 });
  const screenshot = body.screenshot as string;
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  const followersLabel = followers ? getFollowerRangeLabel(followers) : "";

  // The price the form showed for this follower range.
  const feeKobo = recoveryFeeKobo(followers);
  let fee = feeKobo ? feeLine(feeKobo) : "";

  let id: string;
  const phoneOk = /^\+?[\d\s()-]{7,20}$/.test(phone);
  if (user) {
    const result = await openCase(admin, user, {
      title: `${platform}: ${problem.label}`,
      platform,
      accountHandle: username,
      issue: details ? `${problem.label}. ${details}` : problem.label,
      followerRange: followers || undefined,
      termsAccepted: true,
      screenshotUrl: screenshot,
      phone: phoneOk ? phone : "",
      timeline: [{ event: "Request sent from the website" }],
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    id = result.id;
    if (result.coveredBy) fee = `Free with ${result.coveredBy}`;
    // Keep the number, so the team can call or WhatsApp from Messages too.
    if (phoneOk) await admin.from("profiles").update({ phone }).eq("id", user.id).is("phone", null);
  } else {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !phoneOk) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }
    const { data, error } = await admin
      .from("contact_submissions")
      .insert({
        source: "recovery_eligibility",
        name,
        email,
        phone,
        message: `${problem.label} on ${platform} (${username}).${details ? ` ${details}` : ""}`,
        metadata: { platform, problem: problem.label, username, followers: followersLabel, acceptedTerms: true, screenshot, feeKobo },
      })
      .select("id")
      .single();
    if (error || !data) {
      console.error("Failed to save recovery request:", error);
      return NextResponse.json({ error: "save_failed" }, { status: 500 });
    }
    id = data.id as string;
    if ((await getSettings(admin)).alertNewTickets) {
      await sendStaffAlert({
        subject: `Recovery request: ${username} (${platform})`,
        lines: [`${name}, ${phone}, ${email}`, `${problem.label}.`, details, fee && `Recovery fee: ${fee}`, "Screenshot attached. Open the ticket to see it."].filter(Boolean),
        link: "/admin/support",
        client: { name, phone, about: `your recovery request #${id.slice(0, 8).toUpperCase()}`, note: feeKobo ? confirmFeeText(feeKobo) : null },
      });
    }
  }

  const reference = id.slice(0, 8).toUpperCase();
  const message = recoveryMessage({
    reference,
    name,
    platform,
    username,
    problem: problem.label,
    followers: followersLabel,
    fee,
    email: user?.email ?? email,
  });
  return NextResponse.json({ ok: true, reference, caseId: user ? id : null, whatsappUrl: whatsappLink(message) });
}
