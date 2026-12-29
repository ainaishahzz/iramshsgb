-- ============================================================================
-- IRAMS: IT Contractor as First Receiver of New Hospital Staff Complaints
-- Matched to live PKs:
--   users.user_id, complaints.complaints_id, complaint_management.management_id
-- ============================================================================

-- 1. Grant server-side service_role access needed by API routes
--    (/api/complaints/notify-contractor and /api/users)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.users TO service_role;

-- 2. Allow IT Contractor to view:
--    - all unassigned 'Open' complaints (first receiver after User submits)
--    - complaints assigned to them
--    - complaints they personally submitted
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
        OR EXISTS (
          SELECT 1 FROM public.complaint_management cm
          WHERE cm.complaint_id = complaints.complaints_id
            AND cm.assigned_to = auth.uid()
        )
      )
    )
  );

-- 3. Allow IT Contractor to update unassigned 'Open' or assigned complaints,
--    and enforce status permissions in RLS (cannot set Closed or Cancelled!)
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
        OR EXISTS (
          SELECT 1 FROM public.complaint_management cm
          WHERE cm.complaint_id = complaints.complaints_id
            AND cm.assigned_to = auth.uid()
        )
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

-- 4. Allow IT Contractor to view complainant info (and IT Staff/Contractor directory for referral)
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
        OR EXISTS (
          SELECT 1 FROM public.complaints c
          WHERE c.user_id = users.user_id
            AND (
              c.status = 'Open'
              OR EXISTS (
                SELECT 1 FROM public.complaint_management cm
                WHERE cm.complaint_id = c.complaints_id
                  AND cm.assigned_to = auth.uid()
              )
            )
        )
      )
    )
  );

-- 5. Allow IT Contractor to view and insert assignment/referral records
--    (accepting new Open complaints, reassigning to another contractor, referring to IT Staff)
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
      AND EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.complaints_id = complaint_management.complaint_id
          AND c.status = 'Open'
      )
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

-- 6. Allow IT Contractor to read/log progress on Open or assigned complaints
DROP POLICY IF EXISTS "progress_select_by_role" ON public.complaint_progress;
CREATE POLICY "progress_select_by_role"
  ON public.complaint_progress FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.complaints_id = complaint_progress.complaint_id
        AND (
          c.user_id = auth.uid()
          OR (public.get_my_role() = 'IT Contractor' AND c.status = 'Open')
        )
    )
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaint_progress.complaint_id
          AND cm.assigned_to = auth.uid()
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
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.complaints_id = complaint_progress.complaint_id
          AND (
            (c.user_id = auth.uid() AND status = 'Open')
            OR (
              public.get_my_role() = 'IT Contractor'
              AND status IN ('Open', 'Assigned to Contractor', 'In Progress', 'In Monitoring', 'Completed')
              AND c.status = 'Open'
            )
          )
      )
      OR (
        public.get_my_role() = 'IT Contractor'
        AND status IN ('Open', 'Assigned to Contractor', 'In Progress', 'In Monitoring', 'Completed')
        AND EXISTS (
          SELECT 1 FROM public.complaint_management cm
          WHERE cm.complaint_id = complaint_progress.complaint_id
            AND (cm.assigned_to = auth.uid() OR cm.assigned_by = auth.uid())
        )
      )
    )
  );

-- 7. Allow IT Contractor to view feedback/escalation reasons on assigned complaints
DROP POLICY IF EXISTS "feedback_select_by_role" ON public.complaint_feedback;
CREATE POLICY "feedback_select_by_role"
  ON public.complaint_feedback FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaint_feedback.complaint_id
          AND cm.assigned_to = auth.uid()
      )
    )
  );
