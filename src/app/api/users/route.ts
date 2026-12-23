import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_ROLES = ['Hospital Staff', 'IT Staff', 'IT Contractor'] as const;
const ALLOWED_STATUSES = ['Active', 'Inactive'] as const;

export async function POST(request: Request) {
  try {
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
        { error: 'Insufficient permissions. Only IT Staff may register users.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const fullName = String(body.full_name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const staffId = String(body.staff_id ?? '').trim() || null;
    const department = String(body.department ?? '').trim();
    const position = String(body.position ?? '').trim();
    const phoneNumber = String(body.phone_number ?? '').trim();
    const extensionNumber = String(body.extension_number ?? '').trim() || null;
    const workLocation = String(body.work_location ?? '').trim() || department;
    const role = String(body.role ?? 'Hospital Staff');
    const accountStatus = String(body.account_status ?? 'Active');

    if (!fullName || !email || !email.includes('@') || !department) {
      return NextResponse.json(
        { error: 'Full Name, valid Email (Login ID), and Department are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
      return NextResponse.json({ error: 'Invalid Account Type / Role.' }, { status: 400 });
    }

    if (!ALLOWED_STATUSES.includes(accountStatus as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json({ error: 'Invalid Account Status.' }, { status: 400 });
    }

    const admin = createAdminClient();

    // Check duplicate email or staff_id before creating Auth user
    const { data: existingEmail } = await admin
      .from('users')
      .select('user_id')
      .eq('email', email)
      .maybeSingle();

    if (existingEmail) {
      return NextResponse.json(
        { error: 'A user with this Login ID / Email already exists.' },
        { status: 409 }
      );
    }

    if (staffId) {
      const { data: existingStaffId } = await admin
        .from('users')
        .select('user_id')
        .eq('staff_id', staffId)
        .maybeSingle();

      if (existingStaffId) {
        return NextResponse.json(
          { error: 'A user with this Staff / User ID already exists.' },
          { status: 409 }
        );
      }
    }

    // 1. Create Supabase Auth user
    const { data: createdAuth, error: createAuthErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
      ban_duration: accountStatus === 'Inactive' ? '876000h' : 'none',
    });

    if (createAuthErr || !createdAuth.user) {
      return NextResponse.json(
        { error: createAuthErr?.message || 'Failed to create Supabase Auth account.' },
        { status: 400 }
      );
    }

    const newUserId = createdAuth.user.id;

    // 2. Upsert full profile in public.users (rollback Auth user if this fails)
    const { data: profile, error: profileErr } = await admin
      .from('users')
      .upsert(
        {
          user_id: newUserId,
          full_name: fullName,
          email,
          staff_id: staffId,
          department,
          position,
          phone_number: phoneNumber,
          extension_number: extensionNumber,
          work_location: workLocation,
          role,
          account_status: accountStatus,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (profileErr) {
      await admin.auth.admin.deleteUser(newUserId);
      return NextResponse.json({ error: profileErr.message }, { status: 400 });
    }

    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error creating user.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
