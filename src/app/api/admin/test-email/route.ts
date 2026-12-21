import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin/auth";
import { withSenderName } from "@/lib/server/sender";
import { isPlanId } from "@/lib/portal/billing";
import { sendPaymentNotCompletedEmail } from "@/lib/server/payment-attempts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Admins only.
//   /api/admin/test-email                      → plain "Resend works" email to ADMIN_EMAIL
//   /api/admin/test-email?sample=payment&to=…  → both "payment not completed" emails
//                                                (declined card + unfinished), exactly as
//                                                clients get them, marked [Sample].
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
