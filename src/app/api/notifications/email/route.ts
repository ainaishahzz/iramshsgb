import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { sendIramsEmail } from '@/lib/email/resend';

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ sent: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json();
    const to = body.to as string | string[] | undefined;
    const subject = String(body.subject ?? '').trim();
    const heading = String(body.heading ?? '').trim();
    const referenceNo = String(body.referenceNo ?? '').trim();
    const statusLabel = String(body.statusLabel ?? '').trim();
    const summary = String(body.summary ?? '').trim();
    const actionUrl = body.actionUrl ? String(body.actionUrl) : undefined;

    if (!to || !subject || !heading || !referenceNo || !statusLabel || !summary) {
      return NextResponse.json(
        { sent: false, error: 'Missing required email notification fields.' },
        { status: 400 }
      );
    }

    const result = await sendIramsEmail({
      to,
      subject,
      heading,
      referenceNo,
      statusLabel,
      summary,
      actionUrl,
    });

    if (!result.sent) {
      return NextResponse.json(
        {
          sent: false,
          provider: result.provider,
          fallbackUsed: result.fallbackUsed ?? false,
          error: result.error,
        },
        {
          status:
            result.error?.includes('not configured') ||
            result.error?.includes('No email provider configured')
              ? 503
              : 502,
        }
      );
    }

    return NextResponse.json(
      {
        sent: true,
        provider: result.provider,
        fallbackUsed: result.fallbackUsed ?? false,
        id: result.id,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { sent: false, error: err instanceof Error ? err.message : 'Email notification failed.' },
      { status: 500 }
    );
  }
}
