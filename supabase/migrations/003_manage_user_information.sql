-- ============================================================================
-- IRAMS: Manage User Information Migration
-- 1. Add account_status ('Active', 'Inactive') to public.users
-- 2. Update users SELECT RLS so IT Contractor can view complainants of assigned complaints
-- 3. Prevent non-IT Staff from modifying role or account_status
-- ============================================================================

-- 1. Add account_status column (preserving existing data as 'Active')
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Active'
  CHECK (account_status IN ('Active', 'Inactive'));

CREATE INDEX IF NOT EXISTS idx_users_account_status ON public.users (account_status);
CREATE INDEX IF NOT EXISTS idx_users_staff_id ON public.users (staff_id);

-- 2. Replace users_select_own_or_it_staff with scoped role-based SELECT policy
DROP POLICY IF EXISTS "users_select_own_or_it_staff" ON public.users;

CREATE POLICY "users_select_by_role"
  ON public.users FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1
        FROM public.complaints c
        JOIN public.complaint_management cm ON cm.complaint_id = c.id
        WHERE c.user_id = users.id
          AND cm.assigned_to = auth.uid()
      )
    )
  );

-- 3. Strengthen trigger to prevent non-IT Staff from modifying role OR account_status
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
