import nodemailer from 'nodemailer';
import { Resend } from 'resend';

export interface SendIramsEmailInput {
  to: string | string[];
  subject: string;
  heading: string;
  referenceNo: string;
  statusLabel: string;
  summary: string;
  actionUrl?: string;
}

export interface SendIramsEmailResult {
  sent: boolean;
  id?: string;
  provider?: 'smtp' | 'resend';
  fallbackUsed?: boolean;
  smtpError?: string;
  error?: string;
}

function isAmbiguousSmtpTimeout(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; command?: string; responseCode?: number };
  // If we timed out right at/after DATA transmission, delivery outcome is ambiguous;
  // do not blindly resend via fallback to avoid duplicate emails.
  if ((e.code === 'ETIMEDOUT' || e.code === 'ESOCKET') && e.command === 'DATA') {
    return true;
  }
  return false;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailContent(input: SendIramsEmailInput, intendedToNotice?: string) {
  const safeHeading = escapeHtml(input.heading);
  const safeReferenceNo = escapeHtml(input.referenceNo);
  const safeStatusLabel = escapeHtml(input.statusLabel);
  const safeSummary = escapeHtml(input.summary);
  const safeActionUrl = input.actionUrl ? escapeHtml(input.actionUrl) : undefined;
  const noticeHtml = intendedToNotice
    ? `<p style="margin: 0 0 12px 0; font-size: 12px; color: #475569;"><strong>Intended Recipient:</strong> ${escapeHtml(intendedToNotice)}</p>`
    : '';
  const noticeText = intendedToNotice ? `Intended Recipient: ${intendedToNotice}\n` : '';

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background: #003135; color: #ffffff; padding: 16px 20px;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #AFDDE5;">IRAMS • Hospital Sungai Buloh</div>
        <div style="font-size: 16px; font-weight: 600; margin-top: 4px;">${safeHeading}</div>
      </div>
      <div style="padding: 20px; color: #0f172a; font-size: 13px; line-height: 1.6;">
        ${noticeHtml}
        <p style="margin: 0 0 12px 0;"><strong>Reference No:</strong> <span style="font-family: monospace;">${safeReferenceNo}</span></p>
        <p style="margin: 0 0 12px 0;"><strong>Status:</strong> ${safeStatusLabel}</p>
        <p style="margin: 0 0 16px 0; color: #334155;">${safeSummary}</p>
        ${
          safeActionUrl
            ? `<a href="${safeActionUrl}" style="display: inline-block; background: #024950; color: #ffffff; text-decoration: none; padding: 10px 16px; border-radius: 6px; font-size: 12px; font-weight: 600;">View in IRAMS</a>`
            : ''
        }
      </div>
      <div style="background: #f8fafc; padding: 12px 20px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
        Bahagian Teknologi Maklumat, Hospital Sungai Buloh
      </div>
    </div>
  `;

  const text = `${noticeText}${input.heading}\nReference No: ${input.referenceNo}\nStatus: ${input.statusLabel}\n\n${input.summary}`;

  return { html, text };
}

export async function sendIramsEmail(input: SendIramsEmailInput): Promise<SendIramsEmailResult> {
  const smtpUser = (process.env.SMTP_USER ?? process.env.GMAIL_USER)?.trim();
  const smtpPass = (process.env.SMTP_PASS ?? process.env.GMAIL_APP_PASSWORD)?.replace(/\s+/g, '');
  const apiKey = process.env.RESEND_API_KEY?.trim();

  let smtpFailureReason: string | undefined;

  // Step 1: Attempt Primary Provider — Gmail / Custom SMTP (Nodemailer)
  if (smtpUser && smtpPass) {
    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || '465');
    const smtpSecure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : smtpPort === 465;
    const from = process.env.SMTP_FROM?.trim() || `IRAMS Hospital Sungai Buloh <${smtpUser}>`;
    const { html, text } = buildEmailContent(input);

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html,
        text,
      });

      // Step 2: SMTP succeeded — stop here (do NOT trigger Resend)
      return { sent: true, id: info.messageId, provider: 'smtp', fallbackUsed: false };
    } catch (err) {
      smtpFailureReason = err instanceof Error ? err.message : 'Failed to send email via SMTP.';
      console.warn('[IRAMS Email] Primary SMTP failed:', smtpFailureReason);

      // Guard against duplicate email on ambiguous post-DATA SMTP timeout
      if (isAmbiguousSmtpTimeout(err)) {
        return {
          sent: false,
          provider: 'smtp',
          smtpError: smtpFailureReason,
          error:
            'SMTP timed out during message transmission; fallback skipped to avoid duplicate delivery.',
        };
      }
      // Otherwise fall through to Step 3: Resend fallback
    }
  }

  // Step 3: Fallback Provider — Resend API
  if (!apiKey) {
    return {
      sent: false,
      provider: smtpFailureReason ? 'smtp' : undefined,
      smtpError: smtpFailureReason,
      error: smtpFailureReason
        ? `SMTP failed (${smtpFailureReason}) and Resend fallback is not configured.`
        : 'No email provider configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) or RESEND_API_KEY in .env.local / deployment settings.',
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL || 'IRAMS Hospital Sungai Buloh <onboarding@resend.dev>';
  const testRecipient = !process.env.RESEND_FROM_EMAIL
    ? process.env.RESEND_TEST_TO_EMAIL?.trim()
    : undefined;
  const intendedTo = Array.isArray(input.to) ? input.to.join(', ') : input.to;
  const actualTo = testRecipient ? [testRecipient] : input.to;
  const { html, text } = buildEmailContent(input, testRecipient ? intendedTo : undefined);

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: actualTo,
      subject: input.subject,
      html,
      text,
    });

    if (error) {
      console.warn('[IRAMS Email] Resend fallback failed:', error.message);
      return {
        sent: false,
        provider: 'resend',
        fallbackUsed: Boolean(smtpFailureReason),
        smtpError: smtpFailureReason,
        error: smtpFailureReason
          ? `SMTP failed (${smtpFailureReason}); Resend fallback failed (${error.message}).`
          : error.message,
      };
    }

    // Step 4: Resend succeeded
    return {
      sent: true,
      id: data?.id,
      provider: 'resend',
      fallbackUsed: Boolean(smtpFailureReason),
      smtpError: smtpFailureReason,
    };
  } catch (err) {
    const resendErr = err instanceof Error ? err.message : 'Failed to send email via Resend.';
    console.warn('[IRAMS Email] Resend fallback failed:', resendErr);
    return {
      sent: false,
      provider: 'resend',
      fallbackUsed: Boolean(smtpFailureReason),
      smtpError: smtpFailureReason,
      error: smtpFailureReason
        ? `SMTP failed (${smtpFailureReason}); Resend fallback failed (${resendErr}).`
        : resendErr,
    };
  }
}
