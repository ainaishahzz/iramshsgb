-- ============================================================================
-- IRAMS: Manage User Information Migration (Matched to live PK columns)
-- Live PKs: users.user_id, complaints.complaints_id, complaint_management.management_id
-- ============================================================================

-- 1. Add account_status column (preserving existing data as 'Active')
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Active'
  CHECK (account_status IN ('Active', 'Inactive'));

CREATE INDEX IF NOT EXISTS idx_users_account_status ON public.users (account_status);
CREATE INDEX IF NOT EXISTS idx_users_staff_id ON public.users (staff_id);

-- 2. Ensure get_my_role() uses users.user_id
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE user_id = auth.uid();
$$;

-- 3. Replace users SELECT RLS so IT Contractor can view complainants of assigned complaints
DROP POLICY IF EXISTS "users_select_own_or_it_staff" ON public.users;
DROP POLICY IF EXISTS "users_select_by_role" ON public.users;

CREATE POLICY "users_select_by_role"
  ON public.users FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1
        FROM public.complaints c
        JOIN public.complaint_management cm ON cm.complaint_id = c.complaints_id
        WHERE c.user_id = users.user_id
          AND cm.assigned_to = auth.uid()
      )
    )
  );

-- 4. Ensure users UPDATE RLS uses users.user_id
DROP POLICY IF EXISTS "users_update_own_profile" ON public.users;

CREATE POLICY "users_update_own_profile"
  ON public.users FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.get_my_role() = 'IT Staff')
  WITH CHECK (user_id = auth.uid() OR public.get_my_role() = 'IT Staff');

-- 5. Strengthen trigger to prevent non-IT Staff from modifying role OR account_status
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF public.get_my_role() IS DISTINCT FROM 'IT Staff' THEN
      RAISE EXCEPTION 'Only IT Staff may modify user roles.';
    END IF;
  END IF;

  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    IF public.get_my_role() IS DISTINCT FROM 'IT Staff' THEN
      RAISE EXCEPTION 'Only IT Staff may modify account status.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
