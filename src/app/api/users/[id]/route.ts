import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_ROLES = ['Hospital Staff', 'IT Staff', 'IT Contractor'] as const;
const ALLOWED_STATUSES = ['Active', 'Inactive'] as const;

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const targetUserId = context.params.id;
    const supabase = createServerClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { data: callerProfile } = await supabase
      .from('users')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (callerProfile?.role !== 'IT Staff') {
      return NextResponse.json(
        { error: 'Insufficient permissions. Only IT Staff may update user records.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const fullName = String(body.full_name ?? '').trim();
    const staffId = String(body.staff_id ?? '').trim() || null;
    const department = String(body.department ?? '').trim();
    const position = String(body.position ?? '').trim();
    const phoneNumber = String(body.phone_number ?? '').trim();
    const extensionNumber = String(body.extension_number ?? '').trim() || null;
    const workLocation = String(body.work_location ?? '').trim();
    const role = String(body.role ?? 'Hospital Staff');
    const accountStatus = String(body.account_status ?? 'Active');

    if (!fullName || !department || !workLocation) {
      return NextResponse.json(
        { error: 'Full Name, Department, and Work Location are required.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
      return NextResponse.json({ error: 'Invalid Account Type / Role.' }, { status: 400 });
    }

    if (!ALLOWED_STATUSES.includes(accountStatus as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json({ error: 'Invalid Account Status.' }, { status: 400 });
    }

    // Update public.users via caller's IT Staff RLS session (or admin client for Auth ban sync)
    const { data: updated, error: updateErr } = await supabase
      .from('users')
      .update({
        full_name: fullName,
        staff_id: staffId,
        department,
        position,
        phone_number: phoneNumber,
        extension_number: extensionNumber,
        work_location: workLocation,
        role,
        account_status: accountStatus,
      })
      .eq('user_id', targetUserId)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    // Sync active/inactive status to Supabase Auth if SUPABASE_SERVICE_ROLE_KEY is configured
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = createAdminClient();
      await admin.auth.admin.updateUserById(targetUserId, {
        user_metadata: { full_name: fullName },
        ban_duration: accountStatus === 'Inactive' ? '876000h' : 'none',
      });
    }

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error updating user.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
