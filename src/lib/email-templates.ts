import { DEFAULT_BROADCAST_CONTENT, broadcastButtonHref, fillName, firstNameOf, type BroadcastContent } from "@/lib/broadcast-content";
import { INSTAGRAM_STEPS, instagramStepLink } from "@/lib/instagram-links";
import { whatsappTo } from "@/lib/admin/whatsapp";
import { contact, recoveryWhatsappUrl } from "@/lib/site-config";
import { CHECKLIST_DO } from "@/lib/protection-steps";

// "Ada, your free trial has ended." — or "Your free trial has ended." when
// there's no usable first name.
function withName(first: string, text: string): string {
  return first ? `${first}, ${text}` : text.charAt(0).toUpperCase() + text.slice(1);
}

// One line for plain-text emails.
export const INQUIRIES_WHATSAPP_TEXT = `Questions? WhatsApp us: ${contact.inquiriesWhatsappDisplay} (${contact.inquiriesWhatsapp})`;
// Beautiful HTML email templates for client recovery notifications.
// Each template uses inline styles for maximum email client compatibility.

const BRAND_PURPLE = "#0c5c9e";
const BRAND_LIGHT = "#e1f1fe";
const BRAND_DARK = "#1e1b4b";
const BG = "#f0f8ff";
const WHITE = "#ffffff";
const TEXT_DARK = "#1e293b";
const TEXT_MID = "#475569";
const TEXT_LIGHT = "#94a3b8";
const GREEN = "#16a34a";
const GREEN_BG = "#dcfce7";

// Every value interpolated into these templates can come from a client
// (names, case titles, messages, file names), so all string inputs are
// HTML-escaped once, at the top of each template, via escapeOpts().
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeOpts<T extends Record<string, unknown>>(opts: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(opts)) {
    if (typeof value === "string") out[key] = escapeHtml(value);
    else if (Array.isArray(value)) out[key] = value.map((v) => (typeof v === "string" ? escapeHtml(v) : v));
    else out[key] = value;
  }
  return out as T;
}

// Only http(s) links may be rendered as links/images.
function safeUrl(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

// `staff`: emails to the team leave out our own "Chat with us" button.
function wrapper(content: string, { staff = false, header }: { staff?: boolean; header?: string } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <!-- Keep our colours in dark mode where the mail app allows it (Apple Mail). -->
  <meta name="color-scheme" content="light only"/>
  <meta name="supported-color-schemes" content="light"/>
  <style>
    :root{color-scheme:light only;supported-color-schemes:light;}
    /* Outlook app dark mode recolours backgrounds and text separately:
       keep the 'Compulsory' box a dark box with light text there. */
    [data-ogsb] .ms-hero{background-color:#0c1c2f !important;border-color:#0b3a63 !important;}
    [data-ogsc] .ms-hero-title{color:#ffffff !important;}
    [data-ogsc] .ms-hero-text{color:#e1f1fe !important;}
    [data-ogsb] .ms-card{background-color:#0c1c2f !important;border-color:#33475b !important;}
    [data-ogsc] .ms-card-title{color:#ffffff !important;}
    [data-ogsc] .ms-card-text{color:#d4d4d8 !important;}
    /* Phones in dark mode (Apple Mail and others that read this): the
       'Compulsory' box and the step cards turn into dark cards with light
       text, so they stay readable whatever the mail app does. */
    @media (prefers-color-scheme: dark) {
      .ms-hero{background-color:#0c1c2f !important;border-color:#0b3a63 !important;}
      .ms-hero-title{color:#ffffff !important;}
      .ms-hero-text{color:#e1f1fe !important;}
      .ms-hl{color:#96d0fb !important;}
      .ms-hl-red{color:#fca5a5 !important;}
      .ms-card{background-color:#0c1c2f !important;border-color:#33475b !important;}
      .ms-card-label{color:#96d0fb !important;}
      .ms-card-title{color:#ffffff !important;}
      .ms-card-text{color:#d4d4d8 !important;}
    }
  </style>
  <title>MetaShield</title>
</head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        ${header ?? `<tr>
          <td style="background:${BRAND_PURPLE};border-radius:16px 16px 0 0;padding:28px 40px;text-align:center;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center">
                  <div style="display:inline-block;background:rgba(255,255,255,0.15);border-radius:12px;padding:10px 14px;margin-bottom:12px;">
                    <span style="color:${WHITE};font-size:20px;">🛡️</span>
                  </div>
                  <div style="color:${WHITE};font-size:22px;font-weight:700;letter-spacing:-0.3px;">MetaShield</div>
                  <div style="color:rgba(255,255,255,0.75);font-size:13px;margin-top:4px;">Account Recovery &amp; Protection</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>`}

        <!-- Body -->
        <tr>
          <td style="background:${WHITE};padding:40px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
            ${content}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;padding:24px 40px;text-align:center;">
            ${staff ? `<p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">For the MetaShield team only.</p>` : `
            <p style="margin:0 0 14px;color:${TEXT_DARK};font-size:13px;line-height:1.6;">
              Questions? Chat with us on WhatsApp<br/>
              <a href="${contact.inquiriesWhatsapp}" style="display:inline-block;margin-top:8px;background-color:#16a34a;color:#ffffff;font-size:14px;font-weight:800;text-decoration:none;border-radius:999px;padding:9px 18px;">💬 WhatsApp ${contact.inquiriesWhatsappDisplay}</a>
            </p>
            <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
              This email was sent by MetaShield on behalf of your recovery team.<br/>
              We will <strong>never</strong> ask for your social media password.
            </p>`}
            <p style="margin:12px 0 0;color:${TEXT_LIGHT};font-size:11px;">
              © ${new Date().getFullYear()} MetaShield · All rights reserved
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function statusBadge(label: string, color: string, bg: string) {
  return `<span style="display:inline-block;background:${bg};color:${color};font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;padding:4px 12px;border-radius:999px;">${label}</span>`;
}

function ctaButton(text: string, href: string) {
  return `<table cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="background:${BRAND_PURPLE};border-radius:10px;padding:0;">
        <a href="${href}" style="display:inline-block;color:${WHITE};font-size:15px;font-weight:600;padding:14px 28px;text-decoration:none;letter-spacing:-0.2px;">
          ${text} →
        </a>
      </td>
    </tr>
  </table>`;
}

function divider() {
  return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;"/>`;
}

function infoRow(label: string, value: string) {
  return `<tr>
    <td style="padding:8px 0;color:${TEXT_MID};font-size:13px;width:40%;">${label}</td>
    <td style="padding:8px 0;color:${TEXT_DARK};font-size:13px;font-weight:600;">${value}</td>
  </tr>`;
}

const PORTAL_URL = process.env.NEXT_PUBLIC_APP_URL || "https://account-recovery-platform.vercel.app";

// ─── Document submission email (team notification) ─────────────────────────

// 6. Team notification — client submitted documents
export function documentsSubmittedEmail(opts: {
  clientName: string;
  clientEmail: string;
  fileCount: number;
  fileNames: string[];
  caseTitle?: string | null;
}) {
  const { clientName, clientEmail, fileCount, fileNames, caseTitle } = escapeOpts(opts);
  const adminUrl = `${PORTAL_URL}/admin`;
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Documents Submitted", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      📎 ${fileCount} document${fileCount !== 1 ? "s" : ""} submitted by ${clientName}
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      A client has submitted documents through the portal. These are now available to download and review.
    </p>

    <div style="background:#f8fafc;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${infoRow("Client", clientName)}
        ${infoRow("Email", clientEmail)}
        ${caseTitle ? infoRow("Case", caseTitle) : ""}
        ${infoRow("Files submitted", String(fileCount))}
      </table>
    </div>

    ${fileNames.length > 0 ? `
    <h2 style="margin:0 0 10px;color:${TEXT_DARK};font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Files</h2>
    <ul style="margin:0 0 24px;padding:0;list-style:none;">
      ${fileNames.map(name => `
      <li style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9;">
        <span style="color:${BRAND_PURPLE};font-size:16px;">📄</span>
        <span style="color:${TEXT_DARK};font-size:13px;">${name}</span>
      </li>`).join("")}
    </ul>
    ` : ""}

    ${ctaButton("View in Admin Dashboard", adminUrl)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      This is an internal notification. You can reply to the client from the admin messaging panel.
    </p>
  `);
}

// ─── Contact form emails ────────────────────────────────────────────────────

// 6. Team notification — new contact/inquiry received
export function contactNotificationEmail(opts: {
  source: string;
  name: string;
  email: string;
  phone?: string | null;
  message?: string | null;
  platform?: string | null;
  screenshotUrl?: string | null;
}) {
  const { source, name, email, phone, message, platform, screenshotUrl: rawScreenshotUrl } = escapeOpts(opts);
  const screenshotUrl = safeUrl(rawScreenshotUrl);
  const sourceLabel: Record<string, string> = {
    contact_form: "Contact Form",
    health_check: "Account Health Check",
    recovery_eligibility: "Recovery Eligibility Checker",
    payment_receipt: "Payment Receipt",
  };
  const label = sourceLabel[source] ?? source;

  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("New Inquiry", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      📩 New submission via ${label}
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Someone has reached out through the website. Reply directly from this email (reply-to is set to their address).
    </p>

    <div style="background:#f8fafc;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${infoRow("Name", name)}
        ${infoRow("Email", email)}
        ${phone ? infoRow("Phone / WhatsApp", phone) : ""}
        ${platform ? infoRow("Platform", platform) : ""}
        ${infoRow("Source", label)}
      </table>
    </div>

    ${message ? `
    <h2 style="margin:0 0 10px;color:${TEXT_DARK};font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Their message</h2>
    <div style="background:#fffbeb;border-left:4px solid #f59e0b;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:${TEXT_DARK};font-size:14px;line-height:1.8;white-space:pre-wrap;">${message}</p>
    </div>
    ` : ""}

    ${screenshotUrl ? `
    <h2 style="margin:0 0 10px;color:${TEXT_DARK};font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Error Screenshot</h2>
    <div style="margin-bottom:24px;">
      <a href="${screenshotUrl}" target="_blank" style="display:block;">
        <img src="${screenshotUrl}" alt="Client error screenshot" style="max-width:100%;border-radius:8px;border:1px solid #e2e8f0;display:block;" />
      </a>
      <p style="margin:8px 0 0;font-size:12px;color:${TEXT_LIGHT};">
        <a href="${screenshotUrl}" target="_blank" style="color:${BRAND_PURPLE};">Open full image →</a>
      </p>
    </div>
    ` : ""}

    ${clientWhatsappButton(opts.name, opts.phone, "your message")}
    ${ctaButton(`Reply to ${name}`, `mailto:${email}?subject=Re: Your MetaShield inquiry`)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      This is an internal notification. Do not forward to the client.
    </p>
  `, { staff: true });
}

// 7. Client auto-reply — confirms we received their message
export function contactAutoReplyEmail(opts: {
  name: string;
}) {
  const { name } = escapeOpts(opts);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Message Received", GREEN, GREEN_BG)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      ✅ We've got your message, ${name.split(" ")[0]}!
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Thanks for reaching out to <strong>MetaShield</strong>. Your message has been received and a member of our team will follow up with you within <strong>24 hours</strong>.
    </p>

    <div style="background:${BRAND_LIGHT};border-left:4px solid ${BRAND_PURPLE};border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:${BRAND_PURPLE};font-size:14px;font-weight:600;">What happens next?</p>
      <p style="margin:6px 0 0;color:#0b3a63;font-size:13px;line-height:1.7;">
        Our team will review your message and get back to you with an assessment of your situation. You do not need to send another message.
      </p>
    </div>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${[
        ["⏱️", "Response time", "Typically within 24 hours, often faster."],
        ["🔒", "Your privacy", "We will never ask for your social media password."],
        ["📊", "While you wait", "Check your account health score for free using our online tool."],
      ].map(([icon, title, desc]) => `
        <tr>
          <td style="padding:10px 0;vertical-align:top;width:36px;"><span style="font-size:20px;">${icon}</span></td>
          <td style="padding:10px 0 10px 12px;">
            <div style="color:${TEXT_DARK};font-size:14px;font-weight:600;margin-bottom:2px;">${title}</div>
            <div style="color:${TEXT_MID};font-size:13px;line-height:1.6;">${desc}</div>
          </td>
        </tr>
      `).join("")}
    </table>

    ${ctaButton("Check My Account Health — Free", `${PORTAL_URL}/check-my-account`)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      If you sent this by mistake, no action is needed — simply ignore this email.
    </p>
  `);
}

// 1. Case submitted + agent assigned
export function caseSubmittedEmail(opts: {
  clientName: string;
  caseTitle: string;
  agentName?: string | null;
  agentPhone?: string | null;
}) {
  const { clientName, caseTitle, agentName, agentPhone } = escapeOpts(opts);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Case Received", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      Your recovery case is in! 🎉
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, we've received your case and our team is on it.
      Here's a summary of what happens next.
    </p>

    <div style="background:${BG};border-radius:12px;padding:20px 24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${infoRow("Case", caseTitle)}
        ${agentName ? infoRow("Assigned agent", agentName) : ""}
        ${agentPhone ? infoRow("Agent phone", agentPhone) : ""}
        ${infoRow("Status", "Awaiting payment")}
      </table>
    </div>

    ${divider()}

    <h2 style="margin:0 0 16px;color:${TEXT_DARK};font-size:16px;font-weight:700;">What happens next?</h2>
    <table cellpadding="0" cellspacing="0" width="100%">
      ${[
        ["💳", "Pay the recovery fee", "Head to your portal and pay the case fee to unlock recovery work."],
        ["🔍", "Agent begins work", `${agentName || "Your agent"} will start the recovery process immediately after payment is confirmed.`],
        ["📲", "Stay updated", "You'll receive email updates at every stage. Track live in your portal."],
      ].map(([icon, title, desc]) => `
        <tr>
          <td style="padding:10px 0;vertical-align:top;width:36px;">
            <span style="font-size:20px;">${icon}</span>
          </td>
          <td style="padding:10px 0 10px 12px;">
            <div style="color:${TEXT_DARK};font-size:14px;font-weight:600;margin-bottom:2px;">${title}</div>
            <div style="color:${TEXT_MID};font-size:13px;line-height:1.6;">${desc}</div>
          </td>
        </tr>
      `).join("")}
    </table>

    ${ctaButton("Go to my portal", `${PORTAL_URL}/portal`)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      Questions? Reply to this email or message your agent directly in the portal.
    </p>
  `);
}

// 2. Payment / receipt received
export function receiptReceivedEmail(opts: { clientName: string; caseTitle: string }) {
  const { clientName, caseTitle } = escapeOpts(opts);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Payment Received", GREEN, GREEN_BG)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      Payment receipt received ✅
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, we've received your payment receipt for <strong>${caseTitle}</strong>.
      Our team is reviewing and confirming it now — this usually takes just a few minutes.
    </p>

    <div style="background:${GREEN_BG};border-left:4px solid ${GREEN};border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:${GREEN};font-size:14px;font-weight:600;">
        ✅ Receipt submitted successfully
      </p>
      <p style="margin:6px 0 0;color:#166534;font-size:13px;line-height:1.6;">
        You'll receive another email as soon as your payment is confirmed and recovery work begins.
      </p>
    </div>

    ${divider()}

    <h2 style="margin:0 0 12px;color:${TEXT_DARK};font-size:15px;font-weight:700;">What happens after confirmation?</h2>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:14px;line-height:1.7;">
      Once your payment is confirmed, your assigned agent will begin active work on recovering your account.
      You'll receive a notification and can track all progress live in your client portal.
    </p>

    ${ctaButton("Track my case", `${PORTAL_URL}/portal/cases`)}
  `);
}

// 3. Agent assigned
export function agentAssignedEmail(opts: {
  clientName: string;
  caseTitle: string;
  agentName: string;
  agentPhone?: string | null;
}) {
  const { clientName, caseTitle, agentName, agentPhone } = escapeOpts(opts);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Agent Assigned", "#0f74c4", "#e1f1fe")}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      Meet your recovery agent 👋
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, great news! <strong>${agentName}</strong> has been assigned
      to your case and will be handling your recovery personally.
    </p>

    <div style="background:${BRAND_LIGHT};border-radius:12px;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <div style="width:52px;height:52px;background:${BRAND_PURPLE};border-radius:999px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
        <span style="color:white;font-size:22px;font-weight:700;">${agentName[0]}</span>
      </div>
      <div style="color:${BRAND_DARK};font-size:16px;font-weight:700;">${agentName}</div>
      <div style="color:${TEXT_MID};font-size:13px;margin-top:4px;">Recovery Specialist · MetaShield</div>
      ${agentPhone ? `<div style="margin-top:8px;color:${BRAND_PURPLE};font-size:13px;font-weight:600;">📞 ${agentPhone}</div>` : ""}
    </div>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${infoRow("Case", caseTitle)}
      ${infoRow("Agent", agentName)}
      ${agentPhone ? infoRow("Direct contact", agentPhone) : ""}
    </table>

    ${divider()}

    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:14px;line-height:1.7;">
      You can message ${agentName} directly from your portal at any time. They'll keep you updated
      as your recovery progresses.
    </p>

    ${ctaButton("Message my agent", `${PORTAL_URL}/portal/messages`)}
  `);
}

// 4. Stage changed
export function stageChangedEmail(opts: {
  clientName: string;
  caseTitle: string;
  stage: string;
  agentName?: string | null;
}) {
  const { clientName, caseTitle, stage, agentName } = escapeOpts(opts);

  const stageConfig: Record<string, { emoji: string; color: string; bg: string; message: string }> = {
    "Getting Started": { emoji: "🚀", color: "#0f74c4", bg: "#e1f1fe", message: "Your case is now active and recovery work is beginning." },
    "Under Review": { emoji: "🔍", color: "#d97706", bg: "#fef3c7", message: "Our team is reviewing your case details and platform evidence." },
    "Recovery Process": { emoji: "⚙️", color: "#2563eb", bg: "#dbeafe", message: "Active recovery work is underway. Your agent is working on it now." },
    "Awaiting Platform Response": { emoji: "⏳", color: "#0f74c4", bg: "#e1f1fe", message: "We're waiting for the platform to respond. This can take a few days." },
    "Recovered": { emoji: "🎉", color: GREEN, bg: GREEN_BG, message: "Excellent news — your account has been successfully recovered!" },
    "Closed": { emoji: "📁", color: "#64748b", bg: "#f1f5f9", message: "Your case has been closed. Contact us if you need further support." },
  };

  const cfg = stageConfig[stage] ?? { emoji: "📋", color: BRAND_PURPLE, bg: BRAND_LIGHT, message: "Your case has been updated." };

  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Case Update", cfg.color, cfg.bg)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      ${cfg.emoji} Case update: ${stage}
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, here's the latest on your recovery case.
    </p>

    <div style="background:${cfg.bg};border-left:4px solid ${cfg.color};border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <div style="color:${cfg.color};font-size:15px;font-weight:700;margin-bottom:4px;">${stage}</div>
      <p style="margin:0;color:${TEXT_MID};font-size:14px;line-height:1.6;">${cfg.message}</p>
    </div>

    <div style="background:#f8fafc;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${infoRow("Case", caseTitle)}
        ${infoRow("New stage", stage)}
        ${agentName ? infoRow("Your agent", agentName) : ""}
      </table>
    </div>

    ${stage === "Recovered" ? `
      <div style="background:${GREEN_BG};border-radius:12px;padding:20px 24px;margin-bottom:24px;text-align:center;">
        <div style="font-size:40px;margin-bottom:8px;">🎊</div>
        <div style="color:${GREEN};font-size:18px;font-weight:700;">Account Successfully Recovered!</div>
        <p style="margin:8px 0 0;color:#166534;font-size:14px;line-height:1.6;">
          Your account has been restored. Thank you for trusting MetaShield.
        </p>
      </div>
    ` : ""}

    ${ctaButton("View full case details", `${PORTAL_URL}/portal/cases`)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      ${agentName ? `Questions? Message ${agentName} directly in the portal.` : "Questions? Message us in the portal."}
    </p>
  `);
}

// 5. Payment confirmed — recovery work starting
export function paymentConfirmedEmail(opts: {
  clientName: string;
  caseTitle: string;
  agentName?: string | null;
}) {
  const { clientName, caseTitle, agentName } = escapeOpts(opts);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Payment Confirmed", GREEN, GREEN_BG)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      Payment confirmed — recovery starts now! 🚀
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, your payment has been confirmed!
      ${agentName ? `<strong>${agentName}</strong> is now actively working on your case.` : "Your agent is now actively working on your case."}
    </p>

    <div style="background:${GREEN_BG};border-left:4px solid ${GREEN};border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:${GREEN};font-size:14px;font-weight:600;">✅ Payment confirmed &amp; recovery underway</p>
      <p style="margin:6px 0 0;color:#166534;font-size:13px;line-height:1.6;">
        Case: <strong>${caseTitle}</strong>
      </p>
    </div>

    <h2 style="margin:0 0 16px;color:${TEXT_DARK};font-size:15px;font-weight:700;">What to expect:</h2>
    <table cellpadding="0" cellspacing="0" width="100%">
      ${[
        ["📬", "Regular updates", "You'll receive email updates at every stage of the recovery process."],
        ["💬", "Direct messaging", `Message ${agentName || "your agent"} anytime from your portal.`],
        ["📊", "Live tracking", "Track every step in real-time from your client dashboard."],
        ["⏱️", "Timeline", "The process can take up to 9 weeks, depending on the case and Meta's review timeline."],
      ].map(([icon, title, desc]) => `
        <tr>
          <td style="padding:10px 0;vertical-align:top;width:36px;"><span style="font-size:20px;">${icon}</span></td>
          <td style="padding:10px 0 10px 12px;">
            <div style="color:${TEXT_DARK};font-size:14px;font-weight:600;margin-bottom:2px;">${title}</div>
            <div style="color:${TEXT_MID};font-size:13px;line-height:1.6;">${desc}</div>
          </td>
        </tr>
      `).join("")}
    </table>

    ${ctaButton("Track my recovery", `${PORTAL_URL}/portal/cases`)}
  `);
}

// ─── Subscription welcome email ─────────────────────────────────────────────

export function subscriptionWelcomeEmail(opts: {
  clientName: string;
  planName: string;
  planPrice: string;
  priceSuffix: string;
  features: string[];
  renewsOn: string | null;
}) {
  const { clientName, planName, planPrice, priceSuffix, features, renewsOn } = escapeOpts(opts);
  const firstName = firstNameOf(clientName);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Package Active", GREEN, GREEN_BG)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      Welcome to ${planName}${firstName ? `, ${firstName}` : ""}! 🛡️
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Your package is active. Eligible recoveries covered by your plan have no recovery fee — here's what's included.
    </p>

    <div style="background:${BRAND_LIGHT};border-radius:12px;padding:20px 24px;margin-bottom:24px;">
      <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:16px;">
        <span style="color:${BRAND_PURPLE};font-size:22px;font-weight:700;">${planPrice}</span>
        <span style="color:#0c5c9e;font-size:14px;">${priceSuffix}</span>
      </div>
      <ul style="margin:0;padding:0;list-style:none;">
        ${features.map(f => `
        <li style="display:flex;align-items:center;gap:10px;padding:6px 0;color:#0b3a63;font-size:14px;">
          <span style="color:${GREEN};font-weight:700;font-size:16px;">✓</span>
          ${f}
        </li>`).join("")}
      </ul>
    </div>

    ${renewsOn ? `
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:14px;">
      📅 Active until: <strong>${new Date(renewsOn).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</strong>
    </p>
    ` : ""}

    <table cellpadding="0" cellspacing="0" width="100%">
      ${[
        ["🛡️", "Recovery included", "Open a recovery case for an account your plan covers — no recovery fee and no deposit."],
        ["🧭", "Guidance at every step", "We guide you through the recovery, review and appeal processes available to you."],
        ["💬", "Direct access", "Message or call your agent from your portal."],
        ["ℹ️", "Good to know", "Recovery and appeal approval aren't guaranteed — Meta makes the final decisions."],
      ].map(([icon, title, desc]) => `
        <tr>
          <td style="padding:10px 0;vertical-align:top;width:36px;"><span style="font-size:20px;">${icon}</span></td>
          <td style="padding:10px 0 10px 12px;">
            <div style="color:${TEXT_DARK};font-size:14px;font-weight:600;margin-bottom:2px;">${title}</div>
            <div style="color:${TEXT_MID};font-size:13px;line-height:1.6;">${desc}</div>
          </td>
        </tr>
      `).join("")}
    </table>

    ${ctaButton("Go to my portal", `${PORTAL_URL}/portal`)}

    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">
      You can manage or cancel your subscription anytime from the Billing section of your portal.
    </p>
  `);
}

// Final 50% balance is due (sent when recovery completion is recorded).
export function balanceDueEmail(opts: {
  clientName: string;
  caseTitle: string;
  balance: string;
  deadline: string;
  overdue?: boolean;
}) {
  const { clientName, caseTitle, balance, deadline } = escapeOpts(opts);
  const overdue = !!opts.overdue;
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge(overdue ? "Balance Overdue" : "Balance Due", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:24px;font-weight:700;line-height:1.3;">
      ${overdue ? "Your final balance is overdue" : "Your recovery is complete 🎉"}
    </h1>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi <strong>${clientName}</strong>, ${
        overdue
          ? `the remaining balance for <strong>${caseTitle}</strong> was due by <strong>${deadline}</strong>.`
          : `your case <strong>${caseTitle}</strong> has been completed successfully.`
      }
      The remaining 50% of your recovery fee, <strong>${balance}</strong>, ${overdue ? "is now overdue" : `is due by <strong>${deadline}</strong> (24 hours from completion)`}.
    </p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px;">
      ${infoRow("Balance due", balance)}
      ${infoRow("Deadline", deadline)}
    </table>
    <p style="margin:0 0 24px;color:${TEXT_MID};font-size:14px;line-height:1.7;">
      Pay by bank transfer and upload your receipt from your case page.
    </p>
    ${ctaButton("Pay my balance", `${PORTAL_URL}/portal/cases`)}
  `);
}

// Short internal alert to the team (NOTIFY_EMAIL).
export type StaffAlertClient = { name: string; phone?: string | null; about: string; note?: string | null };

// Opens a chat with the client, not with MetaShield.
function clientWhatsappButton(name: string, phone: string | null | undefined, about: string, note?: string | null) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const url = whatsappTo(phone, `Hello ${first}, this is MetaShield about ${about}.${note ? ` ${note}` : ""}`);
  if (!url) return "";
  return `<a href="${escapeHtml(url)}" style="display:block;margin:24px 0 0;background-color:#16a34a;color:#ffffff;font-size:16px;font-weight:800;text-decoration:none;text-align:center;border-radius:999px;padding:14px 20px;">💬 WhatsApp ${first === "there" ? "the client" : escapeHtml(first)}: ${escapeHtml(phone!)}</a>`;
}

export function staffAlertEmail(opts: { title: string; lines: string[]; link?: string | null; client?: StaffAlertClient | null }) {
  const title = escapeHtml(opts.title);
  const lines = opts.lines.map(escapeHtml);
  return wrapper(`
    <h1 style="margin:0 0 16px;color:${BRAND_DARK};font-size:20px;font-weight:700;line-height:1.3;">${title}</h1>
    ${lines.map((l) => `<p style="margin:0 0 8px;color:${TEXT_MID};font-size:14px;line-height:1.6;">${l}</p>`).join("")}
    ${opts.client ? clientWhatsappButton(opts.client.name, opts.client.phone, opts.client.about, opts.client.note) : ""}
    ${opts.link ? ctaButton("Open in admin", `${PORTAL_URL}${opts.link}`) : ""}
  `, { staff: true });
}




// Package renewal reminder: a few days before it ends, and when it ends.
// A paid package ended without renewal: a dramatic goodbye. Makes clear
// that free recovery has stopped, lists the accounts that are now on their
// own, and offers a one-click way back.
export function packageEndedEmail(opts: {
  name: string;
  planName: string;
  price: string;
  priceSuffix: string;
  endsOn: string;
  renewUrl: string;
  accounts?: string[]; // the handles that were protected
}) {
  const { name, planName, price, priceSuffix } = escapeOpts({
    name: opts.name,
    planName: opts.planName,
    price: opts.price,
    priceSuffix: opts.priceSuffix,
  });
  const first = firstNameOf(name);
  const renewUrl = escapeHtml(opts.renewUrl);
  const date = new Date(opts.endsOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const accounts = (opts.accounts ?? []).slice(0, 8).map((a) => escapeHtml(a));
  const lost = [
    ["Free account recovery", "If one of your accounts is hacked or suspended now, you pay the full recovery fee."],
    ["Monthly security checks", "Nobody is watching your accounts for the warning signs any more."],
    ["Your recovery agent on standby", "No one on our team is assigned to you if something goes wrong."],
  ];
  return wrapper(`
    <div style="margin:-8px -8px 24px;padding:32px 24px;border-radius:18px;background:#0c2c4a;background-image:linear-gradient(135deg,#0f74c4 0%,#0c2c4a 55%,#081a2d 100%);text-align:center;">
      <div style="font-size:44px;line-height:1;">💔</div>
      <h1 style="margin:16px 0 8px;color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">
        We&rsquo;re sad to see you go${first ? `, ${first}` : ""}.
      </h1>
      <p style="margin:0;color:#c3e4fd;font-size:15px;line-height:1.6;">
        Your ${planName} package ended on <strong style="color:#ffffff;">${date}</strong>.<br />Your accounts are no longer protected by MetaShield.
      </p>
    </div>

    ${
      accounts.length
        ? `<p style="margin:0 0 10px;color:${TEXT_DARK};font-size:15px;font-weight:700;">From today, ${accounts.length === 1 ? "this account is" : "these accounts are"} on ${accounts.length === 1 ? "its" : "their"} own:</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px;">
      ${accounts
        .map(
          (a) => `<tr><td style="padding:10px 14px;border:1px solid #fde2e0;border-radius:10px;background:#fff7f6;color:${TEXT_DARK};font-size:15px;font-weight:600;">
        <span style="display:inline-block;width:20px;color:#b42318;font-weight:800;">✕</span>${a}<span style="float:right;color:#b42318;font-size:12px;font-weight:700;">Unprotected</span>
      </td></tr><tr><td style="height:6px;"></td></tr>`,
        )
        .join("")}
    </table>`
        : ""
    }

    <div style="margin:0 0 22px;padding:18px 20px;border-radius:14px;background:#fdecea;border:1px solid #f9c9c4;">
      <p style="margin:0 0 12px;color:#7a1a12;font-size:15px;font-weight:800;">What you no longer have</p>
      <table cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;line-height:1.55;">
        ${lost
          .map(
            ([title, why]) => `<tr><td style="padding:0 10px 10px 0;vertical-align:top;color:#b42318;font-weight:800;">✕</td><td style="padding:0 0 10px;color:${TEXT_MID};"><strong style="color:${TEXT_DARK};">${title}</strong><br />${why}</td></tr>`,
          )
          .join("")}
      </table>
    </div>

    <p style="margin:0 0 18px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Suspensions rarely come with a warning. The day it happens is the day you&rsquo;ll wish you were still covered.
      It takes about a minute to come back, and your accounts are protected again as soon as you pay.
    </p>
    ${ctaButton("Bring my protection back", renewUrl)}
    <p style="margin:12px 0 0;color:${TEXT_LIGHT};font-size:13px;text-align:center;">${planName} · ${price}${priceSuffix ? ` ${priceSuffix}` : ""}</p>

    <p style="margin:26px 0 0;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Whatever you decide, thank you for trusting us with your accounts. We&rsquo;ll be here if you need us.<br />
      <strong style="color:${TEXT_DARK};">The MetaShield team</strong>
    </p>
    <p style="margin:16px 0 0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      Free recovery is for accounts that are hacked or still suspended; accounts that are already disabled aren&rsquo;t included.
      Questions? Reply to this email or contact us at ${PORTAL_URL}/contact.
    </p>
  `);
}

export function packageRenewalEmail(opts: {
  name: string;
  planName: string;
  price: string;
  priceSuffix: string;
  endsOn: string;
  kind: "ending_soon" | "ended";
  renewUrl: string;
  freeMonth?: boolean; // the free first month is ending (nothing paid yet)
}) {
  if (opts.freeMonth) return freeMonthEndingEmail(opts);
  const { name, planName, price, priceSuffix } = escapeOpts({
    name: opts.name,
    planName: opts.planName,
    price: opts.price,
    priceSuffix: opts.priceSuffix,
  });
  const renewUrl = escapeHtml(opts.renewUrl);
  const date = new Date(opts.endsOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const ended = opts.kind === "ended";
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge(ended ? "Package ended" : "Renewal reminder", ended ? "#b42318" : BRAND_PURPLE, ended ? "#fdecea" : BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      ${ended ? `Your ${planName} package has ended` : `Your ${planName} package ends on ${date}`}
    </h1>
    <p style="margin:0 0 16px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi ${firstNameOf(name) || "there"}, ${
        ended
          ? `your package ended on <strong>${date}</strong>. Until you renew, new recovery cases are charged the normal recovery fee.`
          : `renew before <strong>${date}</strong> to keep account recovery at no extra recovery fee. Renewing early adds the new period on top — you don't lose any days.`
      }
    </p>
    <p style="margin:0 0 20px;color:${TEXT_DARK};font-size:15px;"><strong>${planName}</strong> · ${price}${priceSuffix ? ` ${priceSuffix}` : ""}</p>
    ${ctaButton("Renew now", renewUrl)}
    <p style="margin:16px 0 0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      You'll pay securely by card. Questions? Reply to this email or contact us at ${PORTAL_URL}/contact.
    </p>
  `);
}

// Why a card payment usually fails, and what to do — shared by the
// checkout and renewal emails.
function paymentHelpBlock() {
  return `
    <div style="margin:0 0 20px;padding:18px 20px;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;">
      <p style="margin:0 0 10px;color:${TEXT_DARK};font-size:14px;font-weight:700;">The usual reasons, and quick fixes</p>
      <table cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;line-height:1.55;color:${TEXT_MID};">
        <tr><td style="padding:0 10px 8px 0;vertical-align:top;">•</td><td style="padding:0 0 8px;"><strong style="color:${TEXT_DARK};">Not enough money on the card</strong> — top up, or use another card.</td></tr>
        <tr><td style="padding:0 10px 8px 0;vertical-align:top;">•</td><td style="padding:0 0 8px;"><strong style="color:${TEXT_DARK};">Online payments are switched off</strong> — turn on online (and international, for cards outside Nigeria) payments in your bank app.</td></tr>
        <tr><td style="padding:0 10px 8px 0;vertical-align:top;">•</td><td style="padding:0 0 8px;"><strong style="color:${TEXT_DARK};">The bank declined it, or the OTP didn't arrive</strong> — try again in a few minutes, or use a different card.</td></tr>
        <tr><td style="padding:0 10px 0 0;vertical-align:top;">•</td><td><strong style="color:${TEXT_DARK};">The card has expired</strong> — use your new card.</td></tr>
      </table>
    </div>`;
}

// A checkout payment for a package wasn't completed: the card was declined
// (failed) or the client left before finishing (abandoned).
export function paymentNotCompletedEmail(opts: {
  name: string;
  planName: string;
  price: string; // "₦10,000/month (≈ $7)"
  kind: "failed" | "abandoned";
  retryUrl: string;
  whatsappUrl: string;
}) {
  const { name, planName, price } = escapeOpts({ name: opts.name, planName: opts.planName, price: opts.price });
  const retryUrl = escapeHtml(opts.retryUrl);
  const whatsappUrl = escapeHtml(opts.whatsappUrl);
  const hi = `Hi ${firstNameOf(name) || "there"},`;
  const failed = opts.kind === "failed";
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge(failed ? "Payment didn't go through" : "Payment not finished", "#b42318", "#fdecea")}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      ${failed ? `Your ${planName} payment didn't go through` : `Your ${planName} package is waiting`}
    </h1>
    <p style="margin:0 0 16px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      ${hi} ${
        failed
          ? "we couldn't complete your payment, so your package isn't active yet and your accounts aren't protected."
          : "you started paying for your package but didn't finish, so it isn't active yet and your accounts aren't protected."
      }
    </p>
    <p style="margin:0 0 20px;color:${TEXT_DARK};font-size:15px;"><strong>${planName}</strong> · ${price}</p>
    ${failed ? paymentHelpBlock() : ""}
    ${ctaButton(failed ? "Try again" : "Finish my payment", retryUrl)}
    <p style="margin:18px 0 0;color:${TEXT_MID};font-size:14px;line-height:1.6;">
      ${failed ? "Still not working?" : "Having trouble paying?"} <a href="${whatsappUrl}" style="color:#0f74c4;font-weight:600;">Message us on WhatsApp</a> and we'll sort it out with you.
    </p>
    ${
      failed
        ? `<p style="margin:14px 0 0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">If money left your account for a payment that didn't go through, your bank normally returns it automatically within a few working days.</p>`
        : ""
    }
  `);
}

// The team checked an account a client added: live (now protected), or
// not found active (deactivated, disabled or doesn't exist).
export function accountCheckEmail(opts: {
  name: string;
  handle: string;
  platform: string;
  verified: boolean;
  reason?: string;
  portalUrl: string;
  whatsappUrl: string;
}) {
  const { name, handle, platform, reason } = escapeOpts({
    name: opts.name,
    handle: opts.handle,
    platform: opts.platform,
    reason: opts.reason ?? "",
  });
  const hi = `Hi ${firstNameOf(name) || "there"},`;
  if (opts.verified) {
    return wrapper(`
      <div style="margin-bottom:8px;">${statusBadge("Protected", "#15803d", "#e7f8ee")}</div>
      <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">${handle} is now protected</h1>
      <p style="margin:0 0 20px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
        ${hi} we've checked your ${platform} account and it's active, so it's now protected by your MetaShield package. Keep it safe by finishing your protection checklist.
      </p>
      ${ctaButton("Open my dashboard", escapeHtml(opts.portalUrl))}
    `);
  }
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Couldn't verify", "#b42318", "#fdecea")}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">We couldn't verify ${handle}</h1>
    <p style="margin:0 0 16px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      ${hi} we checked the ${platform} account you added, but it doesn't look active${reason ? ` (${reason.toLowerCase()})` : ""}. Packages protect active accounts, so this one isn't covered.
    </p>
    <p style="margin:0 0 20px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      If the username was wrong, remove it and add the right one in your dashboard. If your account has been disabled or taken over, message us on WhatsApp and we'll help with a one-off recovery.
    </p>
    ${ctaButton("Message us on WhatsApp", escapeHtml(opts.whatsappUrl))}
    <p style="margin:16px 0 0;color:${TEXT_LIGHT};font-size:12px;">Or open your dashboard: ${escapeHtml(opts.portalUrl)}</p>
  `);
}

// Monthly compliance check: "due" on the client's package date, then one
// "reminder" 7 days later if it still isn't done (Overdue after 14 days).
export function monthlyCheckEmail(opts: {
  name: string;
  accounts: string[]; // e.g. "@shop.ng (Instagram)"
  kind: "due" | "reminder";
  checkUrl: string;
  overdueOn: string; // e.g. "Mon, 5 Jan"
}) {
  const { name, overdueOn } = escapeOpts({ name: opts.name, overdueOn: opts.overdueOn });
  const hi = `Hi ${firstNameOf(name) || "there"},`;
  const list = opts.accounts
    .map((a) => `<li style="margin:0 0 4px;color:${BRAND_DARK};font-size:15px;font-weight:600;">${escapeHtml(a)}</li>`)
    .join("");
  const many = opts.accounts.length > 1;
  const reminder = opts.kind === "reminder";
  return wrapper(`
    <div style="margin-bottom:8px;">${reminder ? statusBadge("Reminder", "#b45309", "#fef3c7") : statusBadge("Monthly check", "#0c5c9e", "#e1f1fe")}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      ${reminder ? "Your monthly check is still waiting" : "Your monthly check is due"}
    </h1>
    <p style="margin:0 0 12px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      ${hi} ${reminder ? "you haven't done this month's compliance check yet for" : "it's time for this month's compliance check on"} ${many ? "these accounts" : "this account"}:
    </p>
    <ul style="margin:0 0 16px;padding-left:20px;">${list}</ul>
    <p style="margin:0 0 20px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      It's 8 quick yes/no questions${many ? " that cover all your accounts at once" : ""} and takes about a minute. If anything's wrong, our team helps you fix it before it becomes a problem.
      ${reminder ? `<strong style="color:${BRAND_DARK};">It shows as Overdue on ${overdueOn}</strong> if it isn't done by then.` : ""}
    </p>
    ${ctaButton("Do my monthly check", escapeHtml(opts.checkUrl))}
    <p style="margin:16px 0 0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      You can also book a monthly team check from your dashboard: our team goes through your accounts with you on WhatsApp.
    </p>
  `);
}

// An automatic renewal charge on the client's saved card didn't go through.
export function autopayFailedEmail(opts: {
  name: string;
  planName: string;
  price: string;
  priceSuffix: string;
  updateCardUrl: string; // Paystack's page for changing the card
  packagesUrl: string;
  whatsappUrl?: string;
}) {
  const { name, planName, price, priceSuffix } = escapeOpts({
    name: opts.name,
    planName: opts.planName,
    price: opts.price,
    priceSuffix: opts.priceSuffix,
  });
  const updateCardUrl = escapeHtml(opts.updateCardUrl);
  const packagesUrl = escapeHtml(opts.packagesUrl);
  const whatsappUrl = escapeHtml(opts.whatsappUrl ?? contact.inquiriesWhatsapp);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Payment didn't go through", "#b42318", "#fdecea")}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      We couldn't renew your ${planName} package
    </h1>
    <p style="margin:0 0 16px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi ${firstNameOf(name) || "there"}, we tried to charge your card for your next period of protection, but the payment didn't go through. Update your card or pay again before your package ends, so your accounts stay protected.
    </p>
    <p style="margin:0 0 20px;color:${TEXT_DARK};font-size:15px;"><strong>${planName}</strong> · ${price}${priceSuffix ? ` ${priceSuffix}` : ""}</p>
    ${paymentHelpBlock()}
    ${ctaButton("Update my card", updateCardUrl)}
    <p style="margin:18px 0 0;color:${TEXT_MID};font-size:14px;line-height:1.6;">
      Or pay from your <a href="${packagesUrl}" style="color:#0f74c4;font-weight:600;">Packages page</a>. Need help? <a href="${whatsappUrl}" style="color:#0f74c4;font-weight:600;">Message us on WhatsApp</a>.
    </p>
  `);
}

// The free first month is ending (or has ended): pay to keep protection,
// and to unlock account recovery at no extra cost.
function freeMonthEndingEmail(opts: {
  name: string;
  planName: string;
  price: string;
  priceSuffix: string;
  endsOn: string;
  kind: "ending_soon" | "ended";
  renewUrl: string;
}) {
  const { name, planName, price, priceSuffix } = escapeOpts({
    name: opts.name,
    planName: opts.planName,
    price: opts.price,
    priceSuffix: opts.priceSuffix,
  });
  const renewUrl = escapeHtml(opts.renewUrl);
  const date = new Date(opts.endsOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const ended = opts.kind === "ended";
  const first = firstNameOf(name);
  return wrapper(`
    ${preheader(ended ? `Your free trial has ended. Pay ${price} to keep your account protected.` : `Your free trial ends on ${date}. Pay ${price} to keep your account protected.`)}
    ${urgencyHero(
      ended ? "Free trial ended" : "Free trial ending",
      ended ? "#dc2626" : "#0f74c4",
      ended ? withName(first, `your free trial has ended.`) : withName(first, `your free trial ends on ${date}.`),
      ended
        ? `Your account is no longer protected by ${planName}. Pay to switch your protection back on.`
        : `Pay before <strong style="color:#ffffff;">${date}</strong> to keep your account protected. Your paid month starts when the free one ends — you don't lose any days.`
    )}
    ${iconList(
      "When you pay, you get:",
      [
        "<strong>Account recovery at no extra cost</strong> — if your account is ever hacked or suspended. Accounts that are already disabled aren't included.",
        "Your account kept protected, with your own MetaShield agent.",
        "No recovery fee and no deposit on covered cases.",
      ],
      "✓",
      "#16a34a"
    )}
    <p style="margin:0 0 6px;color:${TEXT_DARK};font-size:15px;"><strong>${planName}</strong> · ${price}${priceSuffix ? ` ${priceSuffix}` : ""}</p>
    ${bigButton(`Pay ${price} and keep my protection →`, renewUrl)}
    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      You'll pay securely by card through Korapay. Recovery is not guaranteed — Meta makes the final decisions.
    </p>
  `);
}

// ── Paid, but no account added yet ───────────────────────────────────────
// Up to three nudges (n = 1, 2, 3) to clients whose package is active but
// who haven't added the Instagram or Facebook account to protect.
export function addAccountReminderSubject(n: number) {
  return n === 1
    ? "One step left: add the account you want protected"
    : n === 2
      ? "Your MetaShield protection is waiting for your account"
      : "Last reminder: we can't protect an account we don't know about";
}

export function addAccountReminderEmail(opts: { name: string; planName: string; n: number; addUrl: string }) {
  const { name, planName } = escapeOpts({ name: opts.name, planName: opts.planName });
  const first = firstNameOf(name);
  const addUrl = escapeHtml(opts.addUrl);
  const lead =
    opts.n === 1
      ? `Thanks for choosing ${planName}. Your package is active, but you haven&rsquo;t added the Instagram or Facebook account you want us to protect yet.`
      : opts.n === 2
        ? `Your ${planName} package is active and paid for, but there&rsquo;s still no account on it, so we have nothing to watch.`
        : `You&rsquo;re paying for ${planName}, but we still don&rsquo;t know which account to protect. Until you add it, it isn&rsquo;t covered.`;
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Action needed", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      ${first ? `${first}, add` : "Add"} the account you want protected
    </h1>
    <p style="margin:0 0 18px;color:${TEXT_MID};font-size:15px;line-height:1.7;">${lead}</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px;">
      ${[
        ["Add your account", "Sign in and tap Add account. Answer a few quick questions (about 2 minutes)."],
        ["We check it", "Our team confirms the account is live."],
        ["You&rsquo;re protected", "Monthly security checks, and free recovery if it&rsquo;s ever hacked or suspended."],
      ]
        .map(
          ([t, d], i) => `<tr><td style="padding:0 12px 12px 0;vertical-align:top;"><span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:999px;background:${BRAND_LIGHT};color:${BRAND_PURPLE};font-size:13px;font-weight:800;text-align:center;">${i + 1}</span></td><td style="padding:0 0 12px;color:${TEXT_MID};font-size:14px;line-height:1.55;"><strong style="color:${TEXT_DARK};">${t}</strong><br />${d}</td></tr>`,
        )
        .join("")}
    </table>
    ${ctaButton("Add my account", addUrl)}
    <p style="margin:16px 0 0;color:${TEXT_LIGHT};font-size:13px;line-height:1.6;">
      We&rsquo;ll never ask for your password. Need help? Reply to this email or message us on WhatsApp.
    </p>
  `);
}

// ── Password reset ───────────────────────────────────────────────────────
export function passwordResetEmail(opts: { name: string; resetUrl: string }) {
  const first = firstNameOf(escapeHtml(opts.name));
  const resetUrl = escapeHtml(opts.resetUrl);
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Password reset", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 8px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">Set a new password</h1>
    <p style="margin:0 0 20px;color:${TEXT_MID};font-size:15px;line-height:1.7;">
      Hi ${first || "there"}, someone (hopefully you) asked to reset the password for your MetaShield account. Tap the button to choose a new one.
    </p>
    ${ctaButton("Set a new password", resetUrl)}
    <p style="margin:18px 0 0;color:${TEXT_LIGHT};font-size:13px;line-height:1.6;">
      The link works once and expires in about an hour. If you didn&rsquo;t ask for this, ignore this email: your password stays the same.
    </p>
  `);
}

// ── Account health check results ─────────────────────────────────────────
// Sent right after a signed-in client runs the account health check: their
// score, each area's result, and (without a package) a bold pitch for
// Account Protection with a Subscribe button.
export function healthCheckResultsSubject(opts: { handle: string; health: number; level: string }) {
  const tag = opts.level === "high" ? "⚠️ High risk" : opts.level === "medium" ? "Needs attention" : "Healthy";
  return `Your account health results for ${opts.handle}: ${opts.health}/100 (${tag})`;
}

export function healthCheckResultsEmail(opts: {
  name: string;
  handle: string;
  platform: string;
  health: number;
  level: "low" | "medium" | "high";
  categories: { label: string; level: "low" | "medium" | "high" }[];
  subscribeUrl: string;
  historyUrl: string;
  protectedBy?: string | null; // the client's package name, if they have one
}) {
  const { name, handle, platform } = escapeOpts({ name: opts.name, handle: opts.handle, platform: opts.platform });
  const first = firstNameOf(name);
  const subscribeUrl = escapeHtml(opts.subscribeUrl);
  const historyUrl = escapeHtml(opts.historyUrl);
  const tone = {
    low: { label: "Healthy", color: "#15803d", bg: "#dcfce7" },
    medium: { label: "Needs review", color: "#b45309", bg: "#fef3c7" },
    high: { label: "High risk", color: "#b42318", bg: "#fdecea" },
  } as const;
  const overall = tone[opts.level];
  const score = Math.max(0, Math.min(100, Math.round(opts.health)));
  const flagged = opts.categories.filter((c) => c.level !== "low").length;
  const rows = opts.categories
    .map(
      (c) => `<tr>
        <td style="padding:11px 0;border-bottom:1px solid #eef1f6;color:${TEXT_DARK};font-size:14px;">${escapeHtml(c.label)}</td>
        <td align="right" style="padding:11px 0;border-bottom:1px solid #eef1f6;"><span style="display:inline-block;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;color:${tone[c.level].color};background:${tone[c.level].bg};">${tone[c.level].label}</span></td>
      </tr>`,
    )
    .join("");
  const pitch = opts.protectedBy
    ? `<div style="margin:24px 0 0;padding:18px 20px;border-radius:14px;background:#ecfdf3;border:1px solid #b7ebc9;">
        <p style="margin:0;color:#14532d;font-size:15px;font-weight:700;">You&rsquo;re protected with ${escapeHtml(opts.protectedBy)}.</p>
        <p style="margin:6px 0 0;color:${TEXT_MID};font-size:14px;line-height:1.6;">Work through your protection checklist in the portal to raise this score. If an account is ever hacked or suspended, we recover it at no extra cost.</p>
      </div>`
    : `<div style="margin:28px 0 0;padding:28px 24px;border-radius:18px;background:#0c2c4a;background-image:linear-gradient(135deg,#0f74c4 0%,#0c2c4a 55%,#081a2d 100%);text-align:center;">
        <p style="margin:0;color:#ffd48a;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;">${opts.level === "low" ? "Keep it this way" : "Don&rsquo;t wait for a suspension"}</p>
        <h2 style="margin:10px 0 8px;color:#ffffff;font-size:24px;font-weight:800;line-height:1.25;">Protect ${handle} with MetaShield</h2>
        <p style="margin:0 auto;max-width:420px;color:#c3e4fd;font-size:15px;line-height:1.6;">${
          opts.level === "low"
            ? "Healthy today doesn&rsquo;t mean safe tomorrow. Hacks and suspensions come without warning."
            : `We found ${flagged} area${flagged === 1 ? "" : "s"} that could get this account restricted. One problem is all it takes.`
        }</p>
        <table cellpadding="0" cellspacing="0" style="margin:18px auto 0;text-align:left;">
          ${[
            "Account recovery at no extra cost if it&rsquo;s hacked or suspended",
            "Monthly security checks by our team",
            "Your own recovery agent on standby",
          ]
            .map((x) => `<tr><td style="padding:4px 10px 4px 0;color:#7ee2b8;font-size:15px;font-weight:800;vertical-align:top;">✓</td><td style="padding:4px 0;color:#ffffff;font-size:14px;line-height:1.5;">${x}</td></tr>`)
            .join("")}
        </table>
        <a href="${subscribeUrl}" style="display:inline-block;margin-top:22px;padding:15px 30px;border-radius:999px;background:#ffffff;color:#0c2c4a;font-size:16px;font-weight:800;text-decoration:none;">Subscribe to Account Protection &rarr;</a>
        <p style="margin:12px 0 0;color:#c3e4fd;font-size:13px;">From ₦10,000/month (≈ $7). Accounts already disabled aren&rsquo;t included.</p>
      </div>`;
  return wrapper(`
    <div style="margin-bottom:8px;">${statusBadge("Account health results", BRAND_PURPLE, BRAND_LIGHT)}</div>
    <h1 style="margin:16px 0 6px;color:${BRAND_DARK};font-size:22px;font-weight:700;line-height:1.3;">
      ${first ? `${first}, here` : "Here"}&rsquo;s how ${handle} is doing
    </h1>
    <p style="margin:0 0 20px;color:${TEXT_MID};font-size:15px;">${platform} account health check</p>

    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 6px;border:1px solid #e6e9f2;border-radius:16px;">
      <tr><td style="padding:20px 22px;">
        <table cellpadding="0" cellspacing="0" width="100%"><tr>
          <td style="vertical-align:bottom;"><span style="color:${TEXT_DARK};font-size:46px;font-weight:800;line-height:1;">${score}</span><span style="color:${TEXT_LIGHT};font-size:18px;"> /100</span></td>
          <td align="right" style="vertical-align:middle;"><span style="display:inline-block;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:800;color:${overall.color};background:${overall.bg};">${overall.label}</span></td>
        </tr></table>
        <div style="margin-top:14px;height:10px;border-radius:999px;background:#eef1f6;overflow:hidden;"><div style="width:${score}%;height:10px;border-radius:999px;background:${overall.color};"></div></div>
        <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:12px;">${rows}</table>
      </td></tr>
    </table>
    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;">Automated preliminary assessment, not an official platform score. Saved in your <a href="${historyUrl}" style="color:${BRAND_PURPLE};">health check history</a>.</p>
    ${pitch}
  `);
}

// ── Follow-up emails (eligibility check, account health check) ──────────
// Honest urgency only: real reasons to act now, no invented deadlines,
// no guarantees.

function preheader(text: string) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${text}</div>`;
}

function urgencyHero(chip: string, chipColor: string, headline: string, sub: string) {
  return `
    <div style="background-color:#0c1c2f;border-radius:14px;padding:28px 26px;margin:0 0 24px;">
      <span style="display:inline-block;background:${chipColor};color:#ffffff;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;border-radius:999px;padding:6px 12px;">${chip}</span>
      <h1 style="margin:16px 0 10px;color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">${headline}</h1>
      <p style="margin:0;color:#c3e4fd;font-size:15px;line-height:1.6;">${sub}</p>
    </div>`;
}

// A light lavender version of urgencyHero (the protection checklist).
function lightHero(chip: string, chipColor: string, headline: string, sub: string) {
  return `
    <div class="ms-hero" style="background-color:#f0f8ff;border:1px solid #c3e4fd;border-radius:14px;padding:28px 26px;margin:0 0 24px;">
      <span style="display:inline-block;background:${chipColor};color:#ffffff;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;border-radius:999px;padding:6px 12px;">${chip}</span>
      <h1 class="ms-hero-title" style="margin:16px 0 10px;color:#0c1c2f;font-size:26px;font-weight:800;line-height:1.25;">${headline}</h1>
      <p class="ms-hero-text" style="margin:0;color:${TEXT_DARK};font-size:15px;line-height:1.6;">${sub}</p>
    </div>`;
}

function iconList(title: string, items: string[], icon: string, color: string) {
  return `
    <p style="margin:0 0 10px;color:${TEXT_DARK};font-size:15px;font-weight:800;">${title}</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px;">
      ${items
        .map(
          (t) => `
      <tr>
        <td style="width:28px;vertical-align:top;padding:6px 0;color:${color};font-size:16px;font-weight:800;">${icon}</td>
        <td style="vertical-align:top;padding:6px 0;color:${TEXT_MID};font-size:14px;line-height:1.6;">${t}</td>
      </tr>`
        )
        .join("")}
    </table>`;
}

// Light look (broadcast emails): like richText, but a paragraph of numbered
// lines ("1. …"), optionally under a heading line, becomes a lavender box
// with purple numbered circles — the same as the Instagram app-opener page.
function richTextLight(raw: string): string {
  const bold = (t: string) => t.replace(/\*\*([^*]+)\*\*/g, '<strong style="color:inherit;">$1</strong>');
  return escapeHtml(raw)
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => {
      const lines = para.split("\n").map((l) => l.trim());
      const numbered = lines.filter((l) => /^\d+[.)]\s+/.test(l));
      const heading = lines.length > numbered.length + 1 ? null : lines.find((l) => !/^\d+[.)]\s+/.test(l)) ?? null;
      if (numbered.length >= 2 && numbered.length + (heading ? 1 : 0) === lines.length) {
        const rows = numbered
          .map((l) => {
            const [, n, rest] = l.match(/^(\d+)[.)]\s+(.*)$/) as RegExpMatchArray;
            return `<tr>
            <td style="width:34px;vertical-align:top;padding:5px 0;"><div style="width:24px;height:24px;line-height:24px;border-radius:999px;background-color:${BRAND_PURPLE};color:#ffffff;font-size:12px;font-weight:800;text-align:center;">${n}</div></td>
            <td class="ms-card-title" style="vertical-align:top;padding:7px 0 5px;color:${TEXT_DARK};font-size:15px;line-height:1.5;">${bold(rest)}</td>
          </tr>`;
          })
          .join("");
        return `<table class="ms-card" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 18px;background-color:#f0f8ff;border:1px solid #e1f1fe;border-radius:18px;">
        <tr><td style="padding:18px 20px 14px;">
          ${heading ? `<div class="ms-card-label" style="margin:0 0 8px;color:${BRAND_PURPLE};font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;">${heading.replace(/\*\*/g, "")}</div>` : ""}
          <table cellpadding="0" cellspacing="0" width="100%">${rows}</table>
        </td></tr>
      </table>`;
      }
      return `<p style="margin:0 0 14px;color:${TEXT_DARK};font-size:15px;line-height:1.7;">${bold(lines.join("<br>"))}</p>`;
    })
    .join("");
}

// Pill button in the Instagram pink → purple (solid pink where gradients don't show).
function instagramButton(text: string, href: string) {
  return `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 22px;">
      <tr><td align="center" bgcolor="#c13584" style="background-color:#c13584;background-image:linear-gradient(90deg,#d6336c 0%,#a33ea1 55%,#7b3fb8 100%);border-radius:999px;box-shadow:0 8px 20px -8px rgba(193,53,132,0.55);">
        <a href="${href}" style="display:block;padding:17px 24px;color:#ffffff;font-size:17px;font-weight:800;text-decoration:none;">${text}</a>
      </td></tr>
    </table>`;
}

function bigButton(text: string, href: string) {
  return `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 22px;">
      <tr><td align="center" style="background:${BRAND_PURPLE};border-radius:12px;">
        <a href="${href}" style="display:block;padding:17px 24px;color:#ffffff;font-size:17px;font-weight:800;text-decoration:none;">${text}</a>
      </td></tr>
    </table>`;
}

// Sent the morning after someone checked their recovery eligibility (and
// left "email me" ticked) but hasn't opened a case. No prices.
export function eligibilityFollowupSubject(opts: { name: string; platform?: string | null; final?: boolean }) {
  const first = firstNameOf(opts.name);
  if (opts.final) return `Last reminder: ${first ? withName(first, `still`) : "still"} want your ${opts.platform || "account"} back?`;
  return `⏳ ${first ? withName(first, `don't`) : "Don't"} let your ${opts.platform || "account"} go for good`;
}

export function eligibilityFollowupEmail(opts: {
  name: string;
  platform?: string | null;
  issue?: string | null;
  unsubscribeUrl: string;
  final?: boolean; // the second and last reminder, 3 days after the first
}) {
  const { name, platform, issue } = escapeOpts({ name: opts.name, platform: opts.platform ?? "", issue: opts.issue ?? "" });
  const unsubscribeUrl = escapeHtml(opts.unsubscribeUrl);
  const first = firstNameOf(name);
  const acct = platform ? `${platform} account` : "account";
  return wrapper(`
    ${preheader(
      opts.final
        ? "This is our last email about your eligibility check. Meta's appeal window doesn't stay open forever."
        : "Meta only gives a limited time to appeal. Message us on WhatsApp and we'll start right away."
    )}
    ${
      opts.final
        ? urgencyHero(
            "Last reminder",
            "#dc2626",
            withName(first, `still locked out of your ${acct}?`),
            `This is the last time we'll email you about your eligibility check${issue ? ` (<strong style="color:#ffffff;">${issue}</strong>)` : ""}. If you still want your account back, don't leave it any longer — message us on WhatsApp and we'll start right away.`
          )
        : urgencyHero(
            "⏳ Time matters",
            "#dc2626",
            withName(first, `your ${acct} isn't gone yet. But the clock is running.`),
            `You checked your recovery eligibility with MetaShield${issue ? ` (<strong style="color:#ffffff;">${issue}</strong>)` : ""}, and your situation looked like a case we can work on. The sooner we start, the better.`
          )
    }
    ${iconList(
      "Every day you wait:",
      [
        "Meta's window to appeal a disabled account keeps closing — once it closes, the account can be gone for good.",
        "Your followers, customers and messages go unanswered.",
        "Scammers and impersonators can use your name while you're locked out.",
      ],
      "✕",
      "#dc2626"
    )}
    ${iconList(
      "What MetaShield does for you:",
      [
        "We handle your recovery through the available Meta support channels.",
        "Everything happens on WhatsApp — we keep you updated at every step.",
        "We tell you the fee before we start. With a MetaShield package, there's no recovery fee.",
      ],
      "✓",
      "#16a34a"
    )}
    ${bigButton("Start my recovery →", recoveryWhatsappUrl(platform ? `my ${platform} account` : "my account"))}
    <p style="margin:0 0 16px;color:${TEXT_DARK};font-size:14px;line-height:1.7;">
      <strong>P.S.</strong> ${
        opts.final
          ? "We won't email you about this again — if you need us later, we're one message away."
          : "Waiting rarely brings a disabled account back on its own. One WhatsApp message is all it takes to start."
      }
    </p>
    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      An eligibility check does not guarantee recovery — the final decision remains with Meta.
      Questions? WhatsApp us on ${contact.inquiriesWhatsappDisplay}.
    </p>
    <p style="margin:12px 0 0;color:${TEXT_LIGHT};font-size:11px;">
      You received this because you asked us to email you about your eligibility result.
      <a href="${unsubscribeUrl}" style="color:${TEXT_LIGHT};">Unsubscribe</a>
    </p>
  `);
}

// Sent the morning after someone ran the account health check (and left
// "email me" ticked) but has no package yet: the Account Protection packages.
export function protectionFollowupSubject(opts: { name: string; handle?: string | null; riskLevel?: string | null; final?: boolean }) {
  const first = firstNameOf(opts.name);
  const acct = opts.handle || "your account";
  if (opts.final) return `Last reminder: account recovery at no extra cost for ${acct}`;
  return opts.riskLevel === "high" || opts.riskLevel === "medium"
    ? `⚠️ Risk found on ${acct} — get account recovery at no extra cost`
    : `${first ? withName(first, `if`) : "If"} ${acct} is ever hacked or suspended, we recover it at no extra cost`;
}

export function protectionFollowupEmail(opts: {
  name: string;
  platform?: string | null;
  handle?: string | null;
  riskLevel?: string | null;
  unsubscribeUrl: string;
  final?: boolean; // the second and last reminder, 3 days after the first
}) {
  const { name, platform, handle } = escapeOpts({ name: opts.name, platform: opts.platform ?? "", handle: opts.handle ?? "" });
  const unsubscribeUrl = escapeHtml(opts.unsubscribeUrl);
  const first = firstNameOf(name);
  const acct = handle || (platform ? `your ${platform} account` : "your account");
  const risky = opts.riskLevel === "high" || opts.riskLevel === "medium";
  const pkg = (n: string, price: string, covers: string, tag = "") => `
      <tr>
        <td style="padding:12px 14px;border:1px solid #e1f1fe;border-radius:10px;background:#f7fbff;">
          <table cellpadding="0" cellspacing="0" width="100%"><tr>
            <td style="color:${TEXT_DARK};font-size:15px;font-weight:800;">${n}${
              tag ? ` <span style="font-size:10px;font-weight:800;color:${BRAND_PURPLE};background:#e1f1fe;border-radius:999px;padding:3px 8px;margin-left:4px;">${tag}</span>` : ""
            }<div style="color:${TEXT_MID};font-size:12px;font-weight:400;margin-top:3px;">${covers}</div></td>
            <td align="right" style="color:${BRAND_PURPLE};font-size:15px;font-weight:800;white-space:nowrap;">${price}</td>
          </tr></table>
        </td>
      </tr>
      <tr><td style="height:8px;"></td></tr>`;
  return wrapper(`
    ${preheader("One subscription. Account recovery at no extra cost — from ₦10,000/month (≈ $7).")}
    ${urgencyHero(
      opts.final ? "Last reminder" : risky ? "⚠️ Risk found on your account" : "🛡️ Account recovery at no extra cost",
      opts.final || risky ? "#dc2626" : "#0f74c4",
      opts.final
        ? withName(first, `${acct} is still unprotected. Account recovery at no extra cost is one step away.`)
        : withName(first, `if ${acct} is ever hacked or suspended, we recover it — at no extra cost.`),
      `One MetaShield subscription protects your account <strong style="color:#ffffff;">and</strong> covers account recovery at no extra recovery fee.${
        risky ? ` <strong style="color:#ffffff;">Your health check flagged risk factors on this account — don't wait for something to go wrong.</strong>` : ""
      }`
    )}
    ${iconList(
      "Accounts are hacked, mass-reported and disabled every day. Without protection:",
      [
        "You're locked out of your followers, customers and DMs — overnight.",
        "Every day offline costs you sales, reach and trust.",
        "You pay for recovery on top of everything you've already lost.",
      ],
      "✕",
      "#dc2626"
    )}
    ${iconList(
      "With a MetaShield package:",
      [
        "<strong>Account recovery at no extra cost</strong> for eligible cases covered by your plan.",
        "A monthly account security check to catch problems early.",
        "Guidance through every available recovery and appeal process.",
      ],
      "✓",
      "#16a34a"
    )}
    <p style="margin:0 0 10px;color:${TEXT_DARK};font-size:15px;font-weight:800;">Pick your package — recovery included in every one:</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 14px;">
      ${pkg("Watch", "₦10,000/mo · ≈ $7", "Instagram + Facebook")}
      ${pkg("Elite", "₦15,000/mo · ≈ $11", "2 Instagram + Facebook + Meta ad account")}
      ${pkg("Business", "₦25,000/mo · ≈ $18", "Up to 3 Instagram + 3 Facebook + 3 Meta ad accounts")}
    </table>
    ${bigButton("Get recovery at no extra cost →", `${PORTAL_URL}/pricing#packages`)}
    <p style="margin:0 0 16px;color:${TEXT_DARK};font-size:14px;line-height:1.7;">
      <strong>P.S.</strong> ${
        opts.final
          ? "This is the last email about your account check. Protection only works if it's in place <em>before</em> something goes wrong."
          : "Protection only works if it's in place <em>before</em> something goes wrong. From ₦10,000/month (about $7), recovery is covered — no extra cost."
      }
    </p>
    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      Account recovery is provided at no additional recovery service fee for eligible cases covered by your plan.
      Recovery, appeal approval and restriction removal are not guaranteed — Meta makes the final decisions.
    </p>
    <p style="margin:12px 0 0;color:${TEXT_LIGHT};font-size:11px;">
      You received this because you asked us to email you about your account check.
      <a href="${unsubscribeUrl}" style="color:${TEXT_LIGHT};">Unsubscribe</a>
    </p>
  `);
}

// ── Bulk email (Admin → Email users) ─────────────────────────────────────
// Built from what the admin typed (lib/broadcast-content.ts); starts as the
// packages announcement. Every field is escaped; **bold** is the only
// formatting allowed. Always ends with an unsubscribe link.

export const PACKAGES_ANNOUNCEMENT_SUBJECT = "New: account recovery at no extra cost with MetaShield";

// A line that is just {compare} in a bulk email's message: the
// "Without a package / With a package" boxes go there.
const COMPARE_SPOT = /^\s*\{compare\}\s*$/im;

// Escaped text → HTML: **bold**, blank line = new paragraph, line break = <br>.
function richText(raw: string, color: string, size = 15): string {
  return escapeHtml(raw)
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map(
      (para) =>
        `<p style="margin:0 0 14px;color:${color};font-size:${size}px;line-height:1.7;">${para
          .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:inherit;">$1</strong>')
          .replace(/\n/g, "<br>")}</p>`
    )
    .join("");
}

// New Year look: a moving 3D "2027" with fireworks, the headline under it on midnight
// blue (so it still reads with pictures switched off).
export const EMAIL_IMAGES_BASE = `${PORTAL_URL}/email/`;
function newYearHeader(label: string, headline: string) {
  return `<tr>
          <td bgcolor="#0c1c2f" style="background-color:#0c1c2f;border-radius:16px 16px 0 0;text-align:center;">
            <div style="padding:22px 24px 18px;background-color:#06152a;border-radius:16px 16px 0 0;color:#ffffff;font-size:19px;font-weight:700;letter-spacing:-0.3px;">MetaShield</div>
            <img src="${PORTAL_URL}/email/new-year-2027.gif" width="600" alt="2027" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#f5c451;font-size:64px;font-weight:800;text-align:center;"/>
            <div style="padding:10px 28px 36px;">
              ${label ? `<div style="color:#f5c451;font-size:16px;font-weight:700;">${label}</div>` : ""}
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:30px;font-weight:800;line-height:1.2;">${headline}</h1>
            </div>
          </td>
        </tr>`;
}

function goldButton(text: string, href: string) {
  return `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 22px;">
      <tr><td align="center" bgcolor="#f5c451" style="background-color:#f5c451;border-radius:999px;">
        <a href="${href}" style="display:block;padding:17px 24px;color:#0c1c2f;font-size:17px;font-weight:800;text-decoration:none;">${text}</a>
      </td></tr>
    </table>`;
}

export function broadcastEmail(opts: {
  name: string;
  unsubscribeUrl: string;
  reason: "client" | "lead" | "contact";
  content?: BroadcastContent;
}) {
  const c = opts.content ?? DEFAULT_BROADCAST_CONTENT;
  const unsubscribeUrl = escapeHtml(opts.unsubscribeUrl);
  const headline = escapeHtml(fillName(c.headline, opts.name));
  const intro = richText(fillName(c.intro, opts.name), "#c3e4fd").replace(/margin:0 0 14px/g, "margin:0 0 10px");
  const href = escapeHtml(broadcastButtonHref(c, PORTAL_URL));
  const row = (n: string, price: string, covers: string, tag = "") => `
      <tr>
        <td style="padding:12px 14px;border:1px solid #e1f1fe;border-radius:10px;background:#f7fbff;">
          <table cellpadding="0" cellspacing="0" width="100%"><tr>
            <td style="color:${TEXT_DARK};font-size:15px;font-weight:800;">${n}${
              tag ? ` <span style="display:inline-block;white-space:nowrap;font-size:10px;font-weight:800;color:${c.lightLook ? "#be185d" : BRAND_PURPLE};background:${c.lightLook ? "#fce7f3" : "#e1f1fe"};border-radius:999px;padding:3px 8px;margin:2px 0 0 4px;">${tag}</span>` : ""
            }<div style="color:${TEXT_MID};font-size:12px;font-weight:400;margin-top:3px;">${covers}</div></td>
            <td align="right" style="color:${BRAND_PURPLE};font-size:15px;font-weight:800;white-space:nowrap;">${price}</td>
          </tr></table>
        </td>
      </tr>
      <tr><td style="height:8px;"></td></tr>`;
  const aboutPackages = c.showComparison || c.showIncluded || c.showPackages;
  // "Without a package / With a MetaShield package" boxes. A line that is
  // just {compare} in the message puts them there; otherwise they follow it.
  const compare = `<table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px;">
      <tr>
        <td style="padding:14px 16px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;">
          <div style="color:#991b1b;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;">Without a package</div>
          <div style="color:${TEXT_DARK};font-size:14px;margin-top:4px;">Account disabled or ad account issues → <strong style="color:#dc2626;">you pay a recovery fee</strong></div>
        </td>
      </tr>
      <tr><td style="height:8px;"></td></tr>
      <tr>
        <td style="padding:14px 16px;border-radius:12px;background:${GREEN_BG};border:2px solid #86efac;">
          <div style="color:#166534;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;">With a MetaShield package</div>
          <div style="color:${TEXT_DARK};font-size:14px;margin-top:4px;">Account hacked or suspended → <strong style="color:${GREEN};font-size:16px;">₦0 recovery fee</strong></div>
        </td>
      </tr>
    </table>`;
  const hasCompareSpot = COMPARE_SPOT.test(c.message);
  const messageHtml = (html: string) =>
    html.replace(/<p[^>]*>\{compare\}<\/p>/gi, c.showComparison ? compare : "");
  const lightIntro = richText(fillName(c.intro, opts.name), TEXT_MID)
    .replace(/margin:0 0 14px/g, "margin:0 0 10px")
    .replace(/<p style=/g, '<p class="ms-card-text" style=');
  const hero = c.lightLook
    ? `<table class="ms-card" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 24px;border:1px solid #e1f1fe;border-radius:22px;background-color:#ffffff;box-shadow:0 10px 30px -14px rgba(76,29,149,0.25);">
      <tr><td align="center" style="padding:28px 24px 18px;">
        <div style="width:64px;height:64px;line-height:64px;border-radius:18px;background-color:#dd2a7b;background-image:linear-gradient(135deg,#f58529 0%,#dd2a7b 50%,#8134af 100%);font-size:30px;text-align:center;margin:0 auto;">🛡️</div>
        ${c.label ? `<div class="ms-card-label" style="margin-top:16px;color:${BRAND_PURPLE};font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;">${escapeHtml(c.label.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, ""))}</div>` : ""}
        <h1 class="ms-card-title" style="margin:8px 0 12px;color:${TEXT_DARK};font-size:26px;font-weight:800;line-height:1.25;">${headline}</h1>
        ${lightIntro}
      </td></tr>
    </table>`
    : `<div style="background-color:#0c1c2f;border-radius:14px;padding:28px 26px;margin:0 0 24px;">
      ${c.label ? `<span style="display:inline-block;background:#16a34a;color:#ffffff;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;border-radius:999px;padding:6px 12px;margin:0 0 16px;">${escapeHtml(c.label)}</span>` : ""}
      <h1 style="margin:0 0 10px;color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">${headline}</h1>
      ${intro}
    </div>`;
  return wrapper(`
    ${preheader(escapeHtml(fillName(c.intro || c.message || c.headline, opts.name).replace(/\*\*/g, "").replace(/\{compare\}/gi, "").replace(/\s+/g, " ").trim().slice(0, 140)))}
    ${c.newYear ? "" : hero}
    ${c.message ? messageHtml(c.lightLook ? richTextLight(fillName(c.message, opts.name)) : richText(fillName(c.message, opts.name), TEXT_DARK)) : ""}
    ${c.showComparison && !hasCompareSpot ? compare : ""}
    ${
      c.showIncluded
        ? iconList(
            "Every package includes:",
            [
              "<strong>Account recovery at no extra cost</strong> for eligible cases covered by your plan.",
              "Your own recovery agent you can message or call.",
              "Account security checks to catch problems early.",
              "Guidance through every available recovery and appeal process.",
            ],
            "✓",
            "#16a34a"
          )
        : ""
    }
    ${
      c.showPackages
        ? `<p style="margin:0 0 10px;color:${TEXT_DARK};font-size:15px;font-weight:800;">Pick your package:</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 14px;">
      ${row("Watch", "₦10,000/mo · ≈ $7", "Instagram + Facebook", c.freeMonthTags ? "2 weeks free" : "")}
      ${row("Elite", "₦15,000/mo · ≈ $11", "2 Instagram + Facebook + Meta ad account", c.freeMonthTags ? "2 weeks free" : "Recommended")}
      ${row("Business", "₦25,000/mo · ≈ $18", "Up to 3 Instagram + 3 Facebook + 3 Meta ad accounts", c.freeMonthTags ? "2 weeks free" : "")}
    </table>`
        : ""
    }
    ${c.buttonText ? (c.newYear ? goldButton(escapeHtml(c.buttonText), href) : c.lightLook ? instagramButton(escapeHtml(c.buttonText), href) : bigButton(escapeHtml(c.buttonText), href)) : ""}
    ${c.ps ? `<p style="margin:0 0 16px;color:${TEXT_DARK};font-size:14px;line-height:1.7;"><strong>P.S.</strong> ${escapeHtml(fillName(c.ps, opts.name))}</p>` : ""}
    ${
      aboutPackages
        ? `<p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      Account recovery is provided at no additional recovery service fee for eligible cases covered by your plan.
      Recovery, appeal approval and restriction removal are not guaranteed — Meta makes the final decisions.
    </p>`
        : ""
    }
    <p style="margin:12px 0 0;color:${TEXT_LIGHT};font-size:11px;">
      ${
        opts.reason === "client"
          ? "You received this because you have a MetaShield account."
          : opts.reason === "lead"
            ? "You received this because you asked MetaShield to email you."
            : "You received this because you've been in touch with MetaShield."
      }
      <a href="${unsubscribeUrl}" style="color:${TEXT_LIGHT};">Unsubscribe</a>
    </p>
  `, { header: c.newYear ? newYearHeader(escapeHtml(c.label), headline) : undefined });
}

// Plain-text copy sent alongside the designed email (helps it reach the inbox).
export function broadcastText(opts: { name: string; unsubscribeUrl: string; content?: BroadcastContent }) {
  const c = opts.content ?? DEFAULT_BROADCAST_CONTENT;
  const plain = (s: string) => fillName(s, opts.name).replace(/\*\*/g, "");
  const parts = [plain(c.headline), plain(c.intro)];
  const compareText =
    "WITHOUT A PACKAGE\nAccount disabled or ad account issues → you pay a recovery fee\n\nWITH A METASHIELD PACKAGE\nAccount hacked or suspended → ₦0 recovery fee\n(Accounts that are already disabled aren't included.)";
  if (c.message) parts.push(plain(c.message).replace(/^\{compare\}$/gim, c.showComparison ? compareText : "").replace(/\n{3,}/g, "\n\n").trim());
  if (c.showComparison && !COMPARE_SPOT.test(c.message)) parts.push(compareText);
  if (c.showPackages) {
    const free = c.freeMonthTags ? " — 2 weeks free" : "";
    parts.push(
      `Packages:\n- Watch: ₦10,000/month (≈ $7) (Instagram + Facebook)${free}\n- Elite: ₦15,000/month (≈ $11) (2 Instagram + Facebook + Meta ad account)${free}\n- Business: ₦25,000/month (≈ $18) (up to 3 Instagram + 3 Facebook + 3 Meta ad accounts)${free}`
    );
  }
  if (c.buttonText) parts.push(`${c.buttonText.replace(/\s*→\s*$/, "")}: ${broadcastButtonHref(c, PORTAL_URL)}`);
  if (c.ps) parts.push(`P.S. ${plain(c.ps)}`);
  parts.push(INQUIRIES_WHATSAPP_TEXT);
  parts.push(`MetaShield — Account Recovery & Protection\nUnsubscribe: ${opts.unsubscribeUrl}`);
  return parts.filter(Boolean).join("\n\n");
}

// The original announcement (kept for older callers).
export function packagesAnnouncementEmail(opts: { name: string; unsubscribeUrl: string; reason: "client" | "lead" | "contact" }) {
  return broadcastEmail(opts);
}

// ── Protection checklist ────────────────────────────────────────────────
// Sent once a package starts (card payment confirmed, or the admin
// switches it on): the compulsory do's and don'ts that keep the account
// protected. Not sent again when an active package is renewed.

export const PROTECTION_CHECKLIST_SUBJECT = "Compulsory: do these 6 things to keep your account protected";

// ig: which step of our /go/instagram page the button opens — that page
// opens the Instagram APP and shows what to tap (lib/instagram-links.ts).
// The email shows the same taps, in the same numbered style.

const IG_ACCOUNTS_CENTER = instagramStepLink(PORTAL_URL, "center");



const CHECKLIST_DONT: string[] = [
  "<strong>Don't edit your bio or profile details.</strong> Don't change anything — just keep doing your normal posts.",
  "<strong>Don't share your password or login codes</strong> with anyone. MetaShield will never ask for your password.",
  "<strong>Don't click links in DMs or emails</strong> saying your account will be disabled or has a copyright problem. Message us first.",
  "<strong>Don't buy followers or likes</strong>, or use apps that auto-follow, auto-like or track your followers.",
  "<strong>Don't log in on phones or computers you don't own.</strong>",
];

// existing: sent to clients whose package was already running (from Admin
// → Email users) — "is active" instead of "is now active".
export function protectionChecklistEmail(opts: { clientName: string; planName: string; existing?: boolean }) {
  const first = escapeHtml(firstNameOf(opts.clientName));
  const planName = escapeHtml(opts.planName || "MetaShield package");
  // Each step is a card in the same look as the /go/instagram page: icon
  // tile, small purple label, big centred title, its own text, and a
  // full-width Instagram-coloured button. What to tap is on that page.
  const steps = CHECKLIST_DO.map(
    (s, i) => `
      <tr>
        <td style="padding:0 0 14px;">
          <table class="ms-card" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e1f1fe;border-radius:20px;background-color:#ffffff;box-shadow:0 8px 24px -12px rgba(76,29,149,0.18);">
            <tr>
              <td align="center" style="padding:24px 22px 22px;">
                <div style="width:56px;height:56px;line-height:56px;border-radius:16px;background:linear-gradient(135deg,#f58529 0%,#dd2a7b 50%,#8134af 100%);background-color:#dd2a7b;font-size:28px;text-align:center;margin:0 auto;">${s.icon}</div>
                <div class="ms-card-label" style="margin-top:14px;color:${BRAND_PURPLE};font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;">Step ${i + 1} of ${CHECKLIST_DO.length}</div>
                <div class="ms-card-title" style="margin-top:6px;color:${TEXT_DARK};font-size:20px;font-weight:800;line-height:1.3;">${s.title}</div>
                <div class="ms-card-text" style="margin-top:8px;color:${TEXT_MID};font-size:14px;line-height:1.6;">${s.how}</div>
                <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:16px;">
                  <tr><td align="center" bgcolor="#c13584" style="background-color:#c13584;border-radius:999px;">
                    <a href="${instagramStepLink(PORTAL_URL, s.ig)}" style="display:block;padding:13px 10px;color:#ffffff;font-size:14px;font-weight:800;text-decoration:none;white-space:nowrap;">Open Instagram app →</a>
                  </td></tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
  ).join("");
  return wrapper(`
    ${preheader(`Your ${planName} is active. These steps are compulsory to keep your account protected — they take about 10 minutes.`)}
    ${lightHero(
      "Compulsory",
      "#dc2626",
      withName(first, `do these today to keep your account protected.`),
      `Your <strong class="ms-hl" style="color:${BRAND_PURPLE};">${planName}</strong> is ${opts.existing ? "" : "now "}active. To keep your account protected, these steps are <strong class="ms-hl-red" style="color:#dc2626;">compulsory</strong>. They take about 10 minutes.`
    )}
    <p style="margin:0 0 12px;color:${GREEN};font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;">✅ Do these now</p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 14px;">${steps}</table>

    <div style="border:1px solid #fecaca;background:#fef2f2;border-radius:12px;padding:16px 16px 4px;margin:0 0 22px;">
      <p style="margin:0 0 6px;color:#b91c1c;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;">🚫 Do NOT do these</p>
      ${iconList("", CHECKLIST_DONT, "✕", "#dc2626").replace(/<p style="margin:0 0 10px;[^"]*"><\/p>/, "")}
    </div>

    <p style="margin:0 0 10px;color:${TEXT_DARK};font-size:15px;line-height:1.7;">
      Do all the steps in the Instagram app — Accounts Center:
    </p>
    ${bigButton("Open the Instagram app →", IG_ACCOUNTS_CENTER)}
    <p style="margin:0 0 6px;color:${TEXT_DARK};font-size:15px;line-height:1.7;">
      Stuck on a step? Message us on WhatsApp and we'll walk you through it.
    </p>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 22px;">
      <tr><td align="center" style="border:2px solid ${BRAND_PURPLE};border-radius:12px;">
        <a href="${contact.inquiriesWhatsapp}" style="display:block;padding:14px 24px;color:${BRAND_PURPLE};font-size:16px;font-weight:800;text-decoration:none;">WhatsApp us →</a>
      </td></tr>
    </table>
    <p style="margin:0;color:${TEXT_LIGHT};font-size:12px;line-height:1.6;">
      The buttons open the Instagram app. Menu names can look slightly different depending on your app
      version. If you can't find an option, message us.
    </p>
  `);
}

// Plain-text copy of the checklist (sent alongside the designed email).
export function protectionChecklistText(opts: { clientName: string; planName: string; existing?: boolean }) {
  const first = firstNameOf(opts.clientName);
  const planName = opts.planName || "MetaShield package";
  const strip = (s: string) => s.replace(/<[^>]+>/g, "");
  return [
    withName(first, `do these today to keep your account protected.`),
    `Your ${planName} is ${opts.existing ? "" : "now "}active. These steps are compulsory and take about 10 minutes.`,
    "DO THESE NOW:",
    ...CHECKLIST_DO.map(
      (s, i) =>
        `${i + 1}. ${s.title}\n   ${s.how}\n   In the app, tap: ${INSTAGRAM_STEPS[s.ig].path.join(" > ")}\n   Open: ${instagramStepLink(PORTAL_URL, s.ig)}`
    ),
    "DO NOT DO THESE:",
    ...CHECKLIST_DONT.map((d) => `- ${strip(d)}`),
    `Open the Instagram app: ${IG_ACCOUNTS_CENTER}`,
    `Stuck on a step? WhatsApp us: ${contact.inquiriesWhatsappDisplay} (${contact.inquiriesWhatsapp})`,
    INQUIRIES_WHATSAPP_TEXT,
  ].join("\n\n");
}
