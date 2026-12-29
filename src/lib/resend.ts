import { Resend } from "resend";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ReminderStage } from "@/types/database";

let resendInstance: Resend | null = null;

export function getResend(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new Error("Missing RESEND_API_KEY environment variable.");
  }
  if (!resendInstance) {
    resendInstance = new Resend(key);
  }
  return resendInstance;
}

export function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes("..."));
}

export function getFromEmail(workspaceName?: string) {
  const defaultFrom = process.env.RESEND_FROM_EMAIL || "Deskflow <notifications@deskflow.app>";
  if (!workspaceName) return defaultFrom;
  const match = defaultFrom.match(/<(.+)>/);
  const address = match ? match[1] : defaultFrom;
  return `${workspaceName.replace(/[<>"]/g, "")} <${address}>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function emailLayout(params: {
  brandName: string;
  brandColor: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}) {
  const color = /^#[0-9A-Fa-f]{6}$/.test(params.brandColor) ? params.brandColor : "#18181b";
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
      <tr>
        <td align="center">
          <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:20px 28px;border-bottom:1px solid #f4f4f5;">
                <span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${color};margin-right:8px;vertical-align:middle;"></span>
                <span style="font-size:14px;font-weight:600;letter-spacing:-0.01em;vertical-align:middle;">${escapeHtml(params.brandName)}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:#09090b;">${escapeHtml(params.heading)}</h1>
                <div style="font-size:14px;line-height:1.6;color:#3f3f46;">${params.bodyHtml}</div>
                ${
                  params.ctaLabel && params.ctaUrl
                    ? `<div style="margin-top:24px;">
                        <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:${color};color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;">
                          ${escapeHtml(params.ctaLabel)}
                        </a>
                      </div>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;background:#fafafa;border-top:1px solid #f4f4f5;font-size:12px;color:#71717a;">
                ${escapeHtml(params.footerNote || `Sent via ${params.brandName} · Powered by Deskflow`)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendMagicLinkEmail(params: {
  to: string;
  clientName: string;
  workspaceName: string;
  brandColor: string;
  projectTitle: string;
  magicLinkUrl: string;
}) {
  const resend = getResend();
  return resend.emails.send({
    from: getFromEmail(params.workspaceName),
    to: params.to,
    subject: `Your client portal for ${params.projectTitle}`,
    html: emailLayout({
      brandName: params.workspaceName,
      brandColor: params.brandColor,
      heading: `Hi ${params.clientName}, your portal is ready`,
      bodyHtml: `<p style="margin:0 0 12px;">Use the secure one-click link below to access <strong>${escapeHtml(params.projectTitle)}</strong>, review deliverables, check milestone progress, and manage invoices—no password required.</p><p style="margin:0;color:#71717a;font-size:13px;">This link expires automatically for your security.</p>`,
      ctaLabel: "Open Client Portal",
      ctaUrl: params.magicLinkUrl,
    }),
  });
}

export async function sendDeliverableReviewNotification(params: {
  to: string;
  workspaceName: string;
  brandColor: string;
  clientName: string;
  projectTitle: string;
  deliverableTitle: string;
  version: number;
  status: "approved" | "revision_requested";
  feedbackNote?: string | null;
  adminUrl: string;
}) {
  const resend = getResend();
  const approved = params.status === "approved";
  const subject = approved
    ? `Approved: ${params.deliverableTitle} (v${params.version})`
    : `Revision requested: ${params.deliverableTitle} (v${params.version})`;

  const bodyHtml = approved
    ? `<p style="margin:0 0 12px;"><strong>${escapeHtml(params.clientName)}</strong> approved <strong>${escapeHtml(params.deliverableTitle)} (v${params.version})</strong> on <em>${escapeHtml(params.projectTitle)}</em>.</p>${
        params.feedbackNote
          ? `<blockquote style="margin:14px 0 0;padding:12px 14px;border-left:3px solid #10b981;background:#f4f4f5;border-radius:4px;color:#27272a;">${escapeHtml(params.feedbackNote)}</blockquote>`
          : ""
      }`
    : `<p style="margin:0 0 12px;"><strong>${escapeHtml(params.clientName)}</strong> requested a revision on <strong>${escapeHtml(params.deliverableTitle)} (v${params.version})</strong> for <em>${escapeHtml(params.projectTitle)}</em>.</p><blockquote style="margin:14px 0 0;padding:12px 14px;border-left:3px solid #e11d48;background:#fff1f2;border-radius:4px;color:#881337;">${escapeHtml(params.feedbackNote || "No additional note provided.")}</blockquote>`;

  return resend.emails.send({
    from: getFromEmail("Deskflow"),
    to: params.to,
    subject,
    html: emailLayout({
      brandName: params.workspaceName,
      brandColor: params.brandColor,
      heading: approved ? "Deliverable approved" : "Revision requested",
      bodyHtml,
      ctaLabel: "View in Deskflow",
      ctaUrl: params.adminUrl,
    }),
  });
}

export function buildInvoiceReminderCopy(params: {
  stage: ReminderStage;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
  dueDate: string;
  workspaceName: string;
}) {
  const formattedAmount = formatCurrency(params.amountCents, params.currency);
  const formattedDue = formatDate(params.dueDate);

  switch (params.stage) {
    case "pre_due_3d":
      return {
        subject: `Heads-up: Invoice ${params.invoiceNumber} (${formattedAmount}) due ${formattedDue}`,
        heading: "Friendly payment heads-up",
        bodyHtml: `<p style="margin:0 0 12px;">Hi ${escapeHtml(params.clientName)},</p><p style="margin:0 0 12px;">Just a quick heads-up that invoice <strong>${escapeHtml(params.invoiceNumber)}</strong> for <strong>${formattedAmount}</strong> is coming due in 3 days on <strong>${formattedDue}</strong>.</p><p style="margin:0;">You can settle it in a few seconds using the secure payment button below.</p>`,
      };
    case "due_today":
      return {
        subject: `Due today: Invoice ${params.invoiceNumber} (${formattedAmount})`,
        heading: "Invoice due today",
        bodyHtml: `<p style="margin:0 0 12px;">Hi ${escapeHtml(params.clientName)},</p><p style="margin:0 0 12px;">Invoice <strong>${escapeHtml(params.invoiceNumber)}</strong> from <strong>${escapeHtml(params.workspaceName)}</strong> for <strong>${formattedAmount}</strong> is due today (<strong>${formattedDue}</strong>).</p><p style="margin:0;">Thank you for taking care of this—please let us know if you need anything else.</p>`,
      };
    case "overdue_3d":
      return {
        subject: `Polite reminder: Invoice ${params.invoiceNumber} is 3 days past due`,
        heading: "Friendly overdue reminder",
        bodyHtml: `<p style="margin:0 0 12px;">Hi ${escapeHtml(params.clientName)},</p><p style="margin:0 0 12px;">We know things get busy! Invoice <strong>${escapeHtml(params.invoiceNumber)}</strong> for <strong>${formattedAmount}</strong> was due on <strong>${formattedDue}</strong> and appears to be unpaid.</p><p style="margin:0;">If you've already sent payment, please disregard this note. Otherwise, you can pay online right below.</p>`,
      };
    case "overdue_7d":
      return {
        subject: `Action required: Invoice ${params.invoiceNumber} is 7 days overdue`,
        heading: "Overdue invoice notice",
        bodyHtml: `<p style="margin:0 0 12px;">Hi ${escapeHtml(params.clientName)},</p><p style="margin:0 0 12px;">This is a follow-up notice that invoice <strong>${escapeHtml(params.invoiceNumber)}</strong> for <strong>${formattedAmount}</strong> is now <strong>7 days overdue</strong> (original due date: <strong>${formattedDue}</strong>).</p><p style="margin:0;">Please complete payment promptly so we can keep your project schedule moving without interruption.</p>`,
      };
  }
}

export async function sendInvoiceReminderEmail(params: {
  to: string;
  stage: ReminderStage;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
  dueDate: string;
  workspaceName: string;
  brandColor: string;
  paymentUrl: string;
}) {
  const resend = getResend();
  const copy = buildInvoiceReminderCopy(params);

  return resend.emails.send({
    from: getFromEmail(params.workspaceName),
    to: params.to,
    subject: copy.subject,
    html: emailLayout({
      brandName: params.workspaceName,
      brandColor: params.brandColor,
      heading: copy.heading,
      bodyHtml: copy.bodyHtml,
      ctaLabel: `Pay ${formatCurrency(params.amountCents, params.currency)} Now`,
      ctaUrl: params.paymentUrl,
      footerNote: `Automated payment reminder from ${params.workspaceName} · Stops automatically once paid.`,
    }),
  });
}
