import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin/auth";
import { withSenderName } from "@/lib/server/sender";
import { getPlan, isPlanId } from "@/lib/portal/billing";
import { healthCheckResultsEmail, healthCheckResultsSubject, packageEndedEmail } from "@/lib/email-templates";
import { sendPaymentNotCompletedEmail } from "@/lib/server/payment-attempts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Admins only.
//   /api/admin/test-email                      → plain "Resend works" email to ADMIN_EMAIL
//   /api/admin/test-email?sample=payment&to=…  → both "payment not completed" emails
//                                                (declined card + unfinished), exactly as
//                                                clients get them, marked [Sample].
//   /api/admin/test-email?sample=health&to=…   → health check results email (no package)
//   /api/admin/test-email?sample=ended&to=…    → the "sad to see you go" email sent
//                                                when a package ends without renewal.
export async function GET(request: Request) {
  const role = await getAdminRole();
  if (!role || role.type !== "admin") {
    return NextResponse.json({ error: "not_authorized" }, { status: 403 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = withSenderName(process.env.RESEND_FROM_EMAIL);

  if (!apiKey) return NextResponse.json({ error: "RESEND_API_KEY not set" }, { status: 500 });
  if (!fromAddress) return NextResponse.json({ error: "RESEND_FROM_EMAIL not set" }, { status: 500 });

  const url = new URL(request.url);
  if (url.searchParams.get("sample") === "payment") {
    const to = (url.searchParams.get("to") ?? "").trim();
    if (!EMAIL_RE.test(to)) return NextResponse.json({ error: "Add a valid email: &to=you@example.com" }, { status: 400 });
    const planParam = url.searchParams.get("plan") ?? "watch";
    const planId = isPlanId(planParam) ? planParam : "watch";
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;
    const sent: string[] = [];
    for (const kind of ["failed", "abandoned"] as const) {
      const ok = await sendPaymentNotCompletedEmail({ to, name: "", planId, kind, siteUrl, subjectPrefix: "[Sample] " });
      if (ok) sent.push(kind === "failed" ? "Payment didn't go through" : "Payment not finished");
    }
    if (!sent.length) return NextResponse.json({ error: "Email could not be sent" }, { status: 500 });
    return NextResponse.json({ ok: true, to, sent, tryAgainLink: `${siteUrl}/portal/billing?plan=${planId}` });
  }

  if (url.searchParams.get("sample") === "health") {
    const to = (url.searchParams.get("to") ?? "").trim();
    if (!EMAIL_RE.test(to)) return NextResponse.json({ error: "Add a valid email: &to=you@example.com" }, { status: 400 });
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;
    const sample = { handle: "@yourbusiness", health: 58, level: "medium" as const };
    try {
      const { Resend } = await import("resend");
      const { error } = await new Resend(apiKey).emails.send({
        from: fromAddress,
        to,
        subject: `[Sample] ${healthCheckResultsSubject(sample)}`,
        html: healthCheckResultsEmail({
          ...sample,
          name: "",
          platform: "Instagram",
          categories: [
            { label: "Account status", level: "low" },
            { label: "Policy compliance", level: "medium" },
            { label: "Security", level: "high" },
            { label: "Advertising", level: "low" },
            { label: "Business assets", level: "medium" },
          ],
          subscribeUrl: `${siteUrl}/portal/billing`,
          historyUrl: `${siteUrl}/portal/health-checks`,
        }),
      });
      if (error) throw new Error(JSON.stringify(error));
      return NextResponse.json({ ok: true, to, sent: ["Health check results"] });
    } catch (err) {
      return NextResponse.json({ error: String(err) }, { status: 500 });
    }
  }

  if (url.searchParams.get("sample") === "ended") {
    const to = (url.searchParams.get("to") ?? "").trim();
    if (!EMAIL_RE.test(to)) return NextResponse.json({ error: "Add a valid email: &to=you@example.com" }, { status: 400 });
    const planParam = url.searchParams.get("plan") ?? "watch";
    const plan = getPlan(isPlanId(planParam) ? planParam : "watch");
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;
    try {
      const { Resend } = await import("resend");
      const { error } = await new Resend(apiKey).emails.send({
        from: fromAddress,
        to,
        subject: "[Sample] We're sad to see you go 💔 Your protection has ended",
        html: packageEndedEmail({
          name: "",
          planName: plan.name,
          price: plan.price,
          priceSuffix: plan.priceSuffix ?? "",
          endsOn: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          renewUrl: `${siteUrl}/portal/billing?plan=${plan.id}&pay=1`,
          accounts: ["@yourbusiness", "Your Business Page"],
        }),
      });
      if (error) throw new Error(JSON.stringify(error));
      return NextResponse.json({ ok: true, to, sent: ["Package ended"] });
    } catch (err) {
      return NextResponse.json({ error: String(err) }, { status: 500 });
    }
  }

  const toAddress = process.env.ADMIN_EMAIL;
  if (!toAddress) return NextResponse.json({ error: "ADMIN_EMAIL not set" }, { status: 500 });

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: fromAddress,
      to: toAddress,
      subject: "MetaShield — Email test",
      html: "<p>If you see this, Resend is working correctly from <strong>metashield.online</strong>.</p>",
    });
    return NextResponse.json({ ok: true, from: fromAddress, to: toAddress, result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
