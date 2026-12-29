import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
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
    const referenceNo = String(body.referenceNo ?? '').trim();
    const categoryName = String(body.categoryName ?? '').trim();
    const location = String(body.location ?? '').trim();
    const description = String(body.description ?? '').trim();
    const complaintUrl = body.complaintUrl ? String(body.complaintUrl).trim() : undefined;

    if (!referenceNo || !location) {
      return NextResponse.json(
        { sent: false, error: 'Missing required complaint reference or location.' },
        { status: 400 }
      );
    }

    // Verify the authenticated user actually owns this complaint (prevents spoofed alerts)
    const { data: ownedComplaint, error: compErr } = await supabase
      .from('complaints')
      .select('complaints_id, complaint_reference, status, user_id')
      .eq('complaint_reference', referenceNo)
      .maybeSingle();

    if (compErr || !ownedComplaint || ownedComplaint.user_id !== user.id) {
      return NextResponse.json(
        { sent: false, error: 'Complaint record not found or not owned by caller.' },
        { status: 403 }
      );
    }

    const admin = createAdminClient();
    const { data: contractors, error: contractorErr } = await admin
      .from('users')
      .select('user_id, full_name, email, role, account_status')
      .eq('role', 'IT Contractor');

    if (contractorErr) {
      return NextResponse.json(
        {
          sent: false,
          error: `Could not query IT Contractor recipients: ${contractorErr.message}`,
        },
        { status: 502 }
      );
    }

    const recipients = Array.from(
      new Set(
        (contractors ?? [])
          .filter((c) => (c.account_status ?? 'Active') !== 'Inactive' && c.email?.includes('@'))
          .map((c) => c.email.trim().toLowerCase())
          .filter((email) => email !== user.email?.toLowerCase())
      )
    );

    if (recipients.length === 0) {
      return NextResponse.json(
        { sent: false, error: 'No active IT Contractor email recipient found.' },
        { status: 404 }
      );
    }

    const result = await sendIramsEmail({
      to: recipients,
      subject: `[IRAMS] New Complaint (${categoryName || 'IT Issue'}): ${referenceNo}`,
      heading: 'New Hospital Staff IT Complaint (Action Required)',
      referenceNo,
      statusLabel: ownedComplaint.status || 'Open',
      summary: `Category: ${categoryName || '-'}. Location: ${location}. Issue: ${description || '-'}`,
      actionUrl: complaintUrl,
    });

    if (!result.sent) {
      return NextResponse.json(
        {
          sent: false,
          provider: result.provider,
          fallbackUsed: result.fallbackUsed ?? false,
          error: result.error,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        sent: true,
        provider: result.provider,
        fallbackUsed: result.fallbackUsed ?? false,
        recipientCount: recipients.length,
        id: result.id,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        sent: false,
        error: err instanceof Error ? err.message : 'Failed to notify IT Contractor.',
      },
      { status: 500 }
    );
  }
}
