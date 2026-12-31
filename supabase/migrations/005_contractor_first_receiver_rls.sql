-- ============================================================================
-- IRAMS: IT Contractor as First Receiver of New Hospital Staff Complaints
-- Zero-recursion RLS using SECURITY DEFINER helper functions
-- Matched 100% to LIVE Supabase uppercase singular tables & PKs:
--   "USER" (user_id)
--   "ASSET" (asset_id)
--   "COMPLAINT" (complaints_id)
--   "COMPLAINT_MANAGEMENT" (management_id)
--   "COMPLAINT_PROGRESS" (progress_id)
--   "COMPLAINT_RESOLUTION_HISTORY" (resolution_id)
--   "COMPLAINT_FEEDBACK" (feedback_id)
--   "REPORT" (report_id)
-- ============================================================================

-- 1. Grants for server-side API routes (service_role) & authenticated users
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON public."USER" TO service_role;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON public."USER" TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public."ASSET" TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public."COMPLAINT" TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public."COMPLAINT_MANAGEMENT" TO authenticated;
GRANT SELECT, INSERT ON public."COMPLAINT_PROGRESS" TO authenticated;
GRANT SELECT, INSERT ON public."COMPLAINT_RESOLUTION_HISTORY" TO authenticated;
GRANT SELECT, INSERT ON public."COMPLAINT_FEEDBACK" TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public."REPORT" TO authenticated;

-- 2. SECURITY DEFINER helper functions (prevent RLS infinite recursion)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public."USER" WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_complaint_assigned_to_me(p_complaint_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."COMPLAINT_MANAGEMENT" cm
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
    FROM public."COMPLAINT_MANAGEMENT" cm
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
    FROM public."COMPLAINT" c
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
    FROM public."COMPLAINT" c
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
    FROM public."COMPLAINT" c
    WHERE c.user_id = p_user_id
      AND (
        c.status = 'Open'
        OR EXISTS (
          SELECT 1
          FROM public."COMPLAINT_MANAGEMENT" cm
          WHERE cm.complaint_id = c.complaints_id
            AND cm.assigned_to = auth.uid()
        )
      )
  );
$$;

-- 3. Enable RLS on all tables
ALTER TABLE public."USER" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ASSET" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COMPLAINT" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COMPLAINT_MANAGEMENT" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COMPLAINT_PROGRESS" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COMPLAINT_RESOLUTION_HISTORY" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COMPLAINT_FEEDBACK" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."REPORT" ENABLE ROW LEVEL SECURITY;

-- 4. "COMPLAINT" policies (IT Contractor receives all Open complaints first)
DROP POLICY IF EXISTS "complaints_select_by_role" ON public."COMPLAINT";
CREATE POLICY "complaints_select_by_role"
  ON public."COMPLAINT" FOR SELECT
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

DROP POLICY IF EXISTS "complaints_insert_authenticated" ON public."COMPLAINT";
CREATE POLICY "complaints_insert_authenticated"
  ON public."COMPLAINT" FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "complaints_update_by_role" ON public."COMPLAINT";
CREATE POLICY "complaints_update_by_role"
  ON public."COMPLAINT" FOR UPDATE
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

-- 5. "USER" policies (IT Contractor can view IT directory + relevant complainants)
DROP POLICY IF EXISTS "users_select_own_or_it_staff" ON public."USER";
DROP POLICY IF EXISTS "users_select_by_role" ON public."USER";
CREATE POLICY "users_select_by_role"
  ON public."USER" FOR SELECT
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

DROP POLICY IF EXISTS "users_update_own_profile" ON public."USER";
CREATE POLICY "users_update_own_profile"
  ON public."USER" FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.get_my_role() = 'IT Staff')
  WITH CHECK (user_id = auth.uid() OR public.get_my_role() = 'IT Staff');

-- 6. "COMPLAINT_MANAGEMENT" policies
DROP POLICY IF EXISTS "mgmt_select_by_role" ON public."COMPLAINT_MANAGEMENT";
CREATE POLICY "mgmt_select_by_role"
  ON public."COMPLAINT_MANAGEMENT" FOR SELECT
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

DROP POLICY IF EXISTS "mgmt_insert_it_staff" ON public."COMPLAINT_MANAGEMENT";
DROP POLICY IF EXISTS "mgmt_insert_it_and_contractor" ON public."COMPLAINT_MANAGEMENT";
CREATE POLICY "mgmt_insert_it_and_contractor"
  ON public."COMPLAINT_MANAGEMENT" FOR INSERT
  TO authenticated
  WITH CHECK (
    assigned_by = auth.uid()
    AND public.get_my_role() IN ('IT Staff', 'IT Contractor')
  );

DROP POLICY IF EXISTS "mgmt_update_it_staff" ON public."COMPLAINT_MANAGEMENT";
CREATE POLICY "mgmt_update_it_staff"
  ON public."COMPLAINT_MANAGEMENT" FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'IT Staff')
  WITH CHECK (public.get_my_role() = 'IT Staff');

-- 7. "COMPLAINT_PROGRESS" policies
DROP POLICY IF EXISTS "progress_select_by_role" ON public."COMPLAINT_PROGRESS";
CREATE POLICY "progress_select_by_role"
  ON public."COMPLAINT_PROGRESS" FOR SELECT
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

DROP POLICY IF EXISTS "progress_insert_by_role" ON public."COMPLAINT_PROGRESS";
CREATE POLICY "progress_insert_by_role"
  ON public."COMPLAINT_PROGRESS" FOR INSERT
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

-- 8. "COMPLAINT_RESOLUTION_HISTORY" policies
DROP POLICY IF EXISTS "resolution_select_by_role" ON public."COMPLAINT_RESOLUTION_HISTORY";
CREATE POLICY "resolution_select_by_role"
  ON public."COMPLAINT_RESOLUTION_HISTORY" FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR public.is_complaint_owned_by_me(complaint_id)
    OR (
      public.get_my_role() = 'IT Contractor'
      AND public.is_complaint_managed_by_me(complaint_id)
    )
  );

DROP POLICY IF EXISTS "resolution_insert_it_and_assigned_contractor" ON public."COMPLAINT_RESOLUTION_HISTORY";
CREATE POLICY "resolution_insert_it_and_assigned_contractor"
  ON public."COMPLAINT_RESOLUTION_HISTORY" FOR INSERT
  TO authenticated
  WITH CHECK (
    resolved_by = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR (
        public.get_my_role() = 'IT Contractor'
        AND public.is_complaint_managed_by_me(complaint_id)
      )
    )
  );

-- 9. "COMPLAINT_FEEDBACK" policies + auto-status trigger
DROP POLICY IF EXISTS "feedback_select_by_role" ON public."COMPLAINT_FEEDBACK";
CREATE POLICY "feedback_select_by_role"
  ON public."COMPLAINT_FEEDBACK" FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND public.is_complaint_managed_by_me(complaint_id)
    )
  );

DROP POLICY IF EXISTS "feedback_insert_own_complaint" ON public."COMPLAINT_FEEDBACK";
CREATE POLICY "feedback_insert_own_complaint"
  ON public."COMPLAINT_FEEDBACK" FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR public.is_complaint_owned_by_me(complaint_id)
    )
  );

CREATE OR REPLACE FUNCTION public.handle_complaint_feedback_inserted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_status TEXT;
  log_text TEXT;
BEGIN
  IF NEW.is_resolved_confirmed THEN
    next_status := 'Closed';
    log_text := 'Pengadu mengesahkan isu selesai: "' || NEW.feedback_details || '"';
  ELSE
    next_status := 'In Progress';
    log_text := 'Pengadu memaklumkan isu masih berulang: "' || NEW.feedback_details || '"';
  END IF;

  UPDATE public."COMPLAINT"
  SET status = next_status
  WHERE complaints_id = NEW.complaint_id;

  INSERT INTO public."COMPLAINT_PROGRESS" (complaint_id, updated_by, status, progress_description)
  VALUES (NEW.complaint_id, NEW.user_id, next_status, log_text);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_feedback_inserted ON public."COMPLAINT_FEEDBACK";
CREATE TRIGGER trg_complaint_feedback_inserted
  AFTER INSERT ON public."COMPLAINT_FEEDBACK"
  FOR EACH ROW EXECUTE FUNCTION public.handle_complaint_feedback_inserted();
