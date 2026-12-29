-- ============================================================================
-- IRAMS: IT Contractor as First Receiver of New Hospital Staff Complaints
-- Zero-recursion RLS using SECURITY DEFINER helper functions
-- Matched to live PKs:
--   users.user_id, complaints.complaints_id, complaint_management.management_id
-- ============================================================================

-- 1. Grant server-side service_role access needed by API routes
--    (/api/complaints/notify-contractor and /api/users)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.users TO service_role;

-- 2. SECURITY DEFINER helper functions (prevent RLS infinite recursion)
CREATE OR REPLACE FUNCTION public.is_complaint_assigned_to_me(p_complaint_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.complaint_management cm
    WHERE cm.complaint_id = p_complaint_id
      AND cm.assigned_to = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_complaint_managed_by_me(p_complaint_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.complaint_management cm
    WHERE cm.complaint_id = p_complaint_id
      AND (cm.assigned_to = auth.uid() OR cm.assigned_by = auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_complaint_open(p_complaint_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.complaints c
    WHERE c.complaints_id = p_complaint_id
      AND c.status = 'Open'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_complaint_owned_by_me(p_complaint_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.complaints c
    WHERE c.complaints_id = p_complaint_id
      AND c.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_complainant_visible_to_contractor(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.complaints c
    WHERE c.user_id = p_user_id
      AND (
        c.status = 'Open'
        OR EXISTS (
          SELECT 1
          FROM public.complaint_management cm
          WHERE cm.complaint_id = c.complaints_id
            AND cm.assigned_to = auth.uid()
        )
      )
  );
$$;

-- 3. Complaints policies (no direct cross-table RLS subqueries)
DROP POLICY IF EXISTS "complaints_select_by_role" ON public.complaints;
CREATE POLICY "complaints_select_by_role"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND (
        status = 'Open'
        OR public.is_complaint_managed_by_me(complaints_id)
      )
    )
  );

DROP POLICY IF EXISTS "complaints_update_by_role" ON public.complaints;
CREATE POLICY "complaints_update_by_role"
  ON public.complaints FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND (
        status = 'Open'
        OR public.is_complaint_assigned_to_me(complaints_id)
      )
    )
  )
  WITH CHECK (
    public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND status IN ('Open', 'Assigned to Contractor', 'In Progress', 'In Monitoring', 'Completed')
    )
  );

-- 4. Users policies (IT Contractor can view IT directory + relevant complainants)
DROP POLICY IF EXISTS "users_select_by_role" ON public.users;
CREATE POLICY "users_select_by_role"
  ON public.users FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND (
        role IN ('IT Staff', 'IT Contractor')
        OR public.is_complainant_visible_to_contractor(user_id)
      )
    )
  );

-- 5. Complaint Management policies (IT Contractor can view & insert assignment/referral)
DROP POLICY IF EXISTS "mgmt_select_by_role" ON public.complaint_management;
CREATE POLICY "mgmt_select_by_role"
  ON public.complaint_management FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR (
      public.get_my_role() = 'IT Contractor'
      AND public.is_complaint_open(complaint_id)
    )
  );

DROP POLICY IF EXISTS "mgmt_insert_it_staff" ON public.complaint_management;
DROP POLICY IF EXISTS "mgmt_insert_it_and_contractor" ON public.complaint_management;
CREATE POLICY "mgmt_insert_it_and_contractor"
  ON public.complaint_management FOR INSERT
  TO authenticated
  WITH CHECK (
    assigned_by = auth.uid()
    AND public.get_my_role() IN ('IT Staff', 'IT Contractor')
  );

-- 6. Complaint Progress policies
DROP POLICY IF EXISTS "progress_select_by_role" ON public.complaint_progress;
CREATE POLICY "progress_select_by_role"
  ON public.complaint_progress FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR public.is_complaint_owned_by_me(complaint_id)
    OR (
      public.get_my_role() = 'IT Contractor'
      AND (
        public.is_complaint_open(complaint_id)
        OR public.is_complaint_managed_by_me(complaint_id)
      )
    )
  );

DROP POLICY IF EXISTS "progress_insert_by_role" ON public.complaint_progress;
CREATE POLICY "progress_insert_by_role"
  ON public.complaint_progress FOR INSERT
  TO authenticated
  WITH CHECK (
    updated_by = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR (public.is_complaint_owned_by_me(complaint_id) AND status = 'Open')
      OR (
        public.get_my_role() = 'IT Contractor'
        AND status IN ('Open', 'Assigned to Contractor', 'In Progress', 'In Monitoring', 'Completed')
        AND (
          public.is_complaint_open(complaint_id)
          OR public.is_complaint_managed_by_me(complaint_id)
        )
      )
    )
  );

-- 7. Complaint Feedback policies
DROP POLICY IF EXISTS "feedback_select_by_role" ON public.complaint_feedback;
CREATE POLICY "feedback_select_by_role"
  ON public.complaint_feedback FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND public.is_complaint_managed_by_me(complaint_id)
    )
  );
