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

export async function sendIramsEmail(
  input: SendIramsEmailInput
): Promise<{ sent: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      sent: false,
      error: 'RESEND_API_KEY is not configured in .env.local or deployment settings.',
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL || 'IRAMS Hospital Sungai Buloh <onboarding@resend.dev>';
  const testRecipient = !process.env.RESEND_FROM_EMAIL
    ? process.env.RESEND_TEST_TO_EMAIL?.trim()
    : undefined;
  const intendedTo = Array.isArray(input.to) ? input.to.join(', ') : input.to;
  const actualTo = testRecipient ? [testRecipient] : input.to;
  const testNoticeHtml = testRecipient
    ? `<p style="margin: 0 0 12px 0; font-size: 12px; color: #475569;"><strong>Intended Recipient:</strong> ${intendedTo}</p>`
    : '';
  const testNoticeText = testRecipient ? `Intended Recipient: ${intendedTo}\n` : '';

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: actualTo,
      subject: input.subject,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
          <div style="background: #003135; color: #ffffff; padding: 16px 20px;">
            <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #AFDDE5;">IRAMS • Hospital Sungai Buloh</div>
            <div style="font-size: 16px; font-weight: 600; margin-top: 4px;">${input.heading}</div>
          </div>
          <div style="padding: 20px; color: #0f172a; font-size: 13px; line-height: 1.6;">
            ${testNoticeHtml}
            <p style="margin: 0 0 12px 0;"><strong>Reference No:</strong> <span style="font-family: monospace;">${input.referenceNo}</span></p>
            <p style="margin: 0 0 12px 0;"><strong>Status:</strong> ${input.statusLabel}</p>
            <p style="margin: 0 0 16px 0; color: #334155;">${input.summary}</p>
            ${
              input.actionUrl
                ? `<a href="${input.actionUrl}" style="display: inline-block; background: #024950; color: #ffffff; text-decoration: none; padding: 10px 16px; border-radius: 6px; font-size: 12px; font-weight: 600;">View in IRAMS</a>`
                : ''
            }
          </div>
          <div style="background: #f8fafc; padding: 12px 20px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            Bahagian Teknologi Maklumat, Hospital Sungai Buloh
          </div>
        </div>
      `,
      text: `${testNoticeText}${input.heading}\nReference No: ${input.referenceNo}\nStatus: ${input.statusLabel}\n\n${input.summary}`,
    });

    if (error) {
      return { sent: false, error: error.message };
    }

    return { sent: true, id: data?.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Failed to send email via Resend.',
    };
  }
}
