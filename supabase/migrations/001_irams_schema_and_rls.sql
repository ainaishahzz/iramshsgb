-- ============================================================================
-- IRAMS (IT Request and Management System) - Hospital Sungai Buloh
-- Supabase PostgreSQL Schema, Relationships, Indexes, Triggers & RLS Policies
-- ============================================================================

-- Enable UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Users (linked to Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  staff_id TEXT UNIQUE,
  department TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL DEFAULT '',
  phone_number TEXT NOT NULL DEFAULT '',
  extension_number TEXT,
  work_location TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'Hospital Staff'
    CHECK (role IN ('Hospital Staff', 'IT Staff', 'IT Contractor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Assets (Hospital ICT Asset Registry)
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_name TEXT NOT NULL,
  asset_serial_number TEXT NOT NULL UNIQUE,
  asset_code TEXT UNIQUE,
  asset_category TEXT NOT NULL,
  location TEXT NOT NULL,
  device_id TEXT,
  ip_address TEXT,
  asset_status TEXT NOT NULL DEFAULT 'Under Contract'
    CHECK (asset_status IN (
      'Under Contract',
      'KKM Asset',
      'Out of Contract',
      'Active',
      'Under Maintenance',
      'Decommissioned'
    )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Complaints (Central Entity - Borang Aduan IT HSgB-IT-FORM-006)
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_reference TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  complaint_category TEXT NOT NULL
    CHECK (complaint_category IN (
      'Komputer / Notebook',
      'Pencetak',
      'Internet',
      'Lain-lain',
      'Hardware',
      'Software',
      'Network',
      'Printer',
      'Hospital Application'
    )),
  other_category_detail TEXT,
  complaint_title TEXT NOT NULL,
  complaint_description TEXT NOT NULL,
  location TEXT NOT NULL,
  priority TEXT
    CHECK (priority IS NULL OR priority IN (
      'Severity 1',
      'Severity 2',
      'Severity 2A',
      'Severity 2B',
      'Severity 3',
      'Low',
      'Medium',
      'High',
      'Critical'
    )),
  status TEXT NOT NULL DEFAULT 'Open'
    CHECK (status IN (
      'Open',
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
      'Completed',
      'Closed',
      'Cancelled'
    )),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.4 Complaint Management (Assignment, Escalation & SLA Tracking)
CREATE TABLE IF NOT EXISTS public.complaint_management (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE RESTRICT,
  assigned_to UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  assigned_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  support_level TEXT NOT NULL DEFAULT 'Level 1'
    CHECK (support_level IN ('Level 1', 'Level 2', 'Level 3')),
  assignment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  remarks TEXT,
  escalation_reason TEXT,
  sla_category TEXT,
  severity_level TEXT,
  response_time_target INT,   -- target in minutes
  resolution_time_target INT, -- target in minutes
  deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Complaint Progress (Immutable Audit Trail of Status Updates)
CREATE TABLE IF NOT EXISTS public.complaint_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE RESTRICT,
  updated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL
    CHECK (status IN (
      'Open',
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
      'Completed',
      'Closed',
      'Cancelled'
    )),
  progress_description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.6 Complaint Resolution History
CREATE TABLE IF NOT EXISTS public.complaint_resolution_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE RESTRICT,
  resolved_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  troubleshooting_actions TEXT,
  troubleshooting_method TEXT,
  resolution_description TEXT NOT NULL,
  equipment_replacement_details TEXT,
  resolution_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.7 Complaint Feedback (Hospital Staff Post-Resolution Verification)
CREATE TABLE IF NOT EXISTS public.complaint_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  is_resolved_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  feedback_details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.8 Reports (Generated Monthly / KPI Report Metadata)
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  report_type TEXT NOT NULL,
  report_period_start DATE NOT NULL,
  report_period_end DATE NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (report_period_end >= report_period_start)
);

-- ============================================================================
-- 2. DYNAMIC DASHBOARD VIEW (Replaces duplicate dashboard table)
-- ============================================================================

CREATE OR REPLACE VIEW public.v_dashboard_summary AS
SELECT
  COUNT(*) AS total_complaints,
  COUNT(*) FILTER (WHERE status NOT IN ('Closed', 'Cancelled')) AS active_complaints,
  COUNT(*) FILTER (WHERE status = 'Open') AS open_complaints,
  COUNT(*) FILTER (WHERE status IN ('Assigned to Contractor', 'In Progress')) AS in_progress_complaints,
  COUNT(*) FILTER (WHERE status = 'In Monitoring') AS kiv_complaints,
  COUNT(*) FILTER (WHERE status = 'Completed') AS completed_complaints,
  COUNT(*) FILTER (WHERE status = 'Closed') AS closed_complaints,
  COUNT(*) FILTER (WHERE status = 'Cancelled') AS cancelled_complaints
FROM public.complaints;

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_complaints_reference ON public.complaints (complaint_reference);
CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON public.complaints (user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints (status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints (complaint_category);
CREATE INDEX IF NOT EXISTS idx_complaints_submitted_at ON public.complaints (submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_complaint_mgmt_complaint_id ON public.complaint_management (complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_mgmt_assigned_to ON public.complaint_management (assigned_to);

CREATE INDEX IF NOT EXISTS idx_complaint_progress_complaint_id ON public.complaint_progress (complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_resolution_complaint_id ON public.complaint_resolution_history (complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_feedback_complaint_id ON public.complaint_feedback (complaint_id);

CREATE INDEX IF NOT EXISTS idx_assets_serial ON public.assets (asset_serial_number);
CREATE INDEX IF NOT EXISTS idx_assets_status ON public.assets (asset_status);

-- ============================================================================
-- 4. FUNCTIONS & TRIGGERS
-- ============================================================================

-- 4.1 Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_assets_updated_at ON public.assets;
CREATE TRIGGER trg_assets_updated_at
  BEFORE UPDATE ON public.assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Securely link new Supabase Auth user -> public.users (always defaults to 'Hospital Staff')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'Hospital Staff'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 4.3 Helper function to read current user's role safely in RLS without recursion
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- 4.4 Prevent non-IT Staff from escalating their own role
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
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.users;
CREATE TRIGGER trg_prevent_role_self_escalation
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_management ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_resolution_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ---- users ----
CREATE POLICY "users_select_own_or_it_staff"
  ON public.users FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
  );

CREATE POLICY "users_update_own_profile"
  ON public.users FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.get_my_role() = 'IT Staff')
  WITH CHECK (id = auth.uid() OR public.get_my_role() = 'IT Staff');

-- ---- assets ----
CREATE POLICY "assets_select_authenticated"
  ON public.assets FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "assets_insert_it_and_contractor"
  ON public.assets FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() IN ('IT Staff', 'IT Contractor'));

CREATE POLICY "assets_update_it_staff"
  ON public.assets FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'IT Staff')
  WITH CHECK (public.get_my_role() = 'IT Staff');

-- ---- complaints ----
CREATE POLICY "complaints_select_by_role"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaints.id
          AND cm.assigned_to = auth.uid()
      )
    )
  );

CREATE POLICY "complaints_insert_authenticated"
  ON public.complaints FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "complaints_update_by_role"
  ON public.complaints FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaints.id
          AND cm.assigned_to = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.get_my_role() = 'IT Staff'
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaints.id
          AND cm.assigned_to = auth.uid()
      )
    )
  );

-- ---- complaint_management ----
CREATE POLICY "mgmt_select_by_role"
  ON public.complaint_management FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR assigned_to = auth.uid()
  );

CREATE POLICY "mgmt_insert_it_staff"
  ON public.complaint_management FOR INSERT
  TO authenticated
  WITH CHECK (
    public.get_my_role() = 'IT Staff'
    AND assigned_by = auth.uid()
  );

CREATE POLICY "mgmt_update_it_staff"
  ON public.complaint_management FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'IT Staff')
  WITH CHECK (public.get_my_role() = 'IT Staff');

-- ---- complaint_progress ----
CREATE POLICY "progress_select_by_role"
  ON public.complaint_progress FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_progress.complaint_id
        AND c.user_id = auth.uid()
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

CREATE POLICY "progress_insert_by_role"
  ON public.complaint_progress FOR INSERT
  TO authenticated
  WITH CHECK (
    updated_by = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.id = complaint_progress.complaint_id
          AND c.user_id = auth.uid()
          AND status = 'Open'
      )
      OR (
        public.get_my_role() = 'IT Contractor'
        AND EXISTS (
          SELECT 1 FROM public.complaint_management cm
          WHERE cm.complaint_id = complaint_progress.complaint_id
            AND cm.assigned_to = auth.uid()
        )
      )
    )
  );

-- ---- complaint_resolution_history ----
CREATE POLICY "resolution_select_by_role"
  ON public.complaint_resolution_history FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'IT Staff'
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_resolution_history.complaint_id
        AND c.user_id = auth.uid()
    )
    OR (
      public.get_my_role() = 'IT Contractor'
      AND EXISTS (
        SELECT 1 FROM public.complaint_management cm
        WHERE cm.complaint_id = complaint_resolution_history.complaint_id
          AND cm.assigned_to = auth.uid()
      )
    )
  );

CREATE POLICY "resolution_insert_it_and_assigned_contractor"
  ON public.complaint_resolution_history FOR INSERT
  TO authenticated
  WITH CHECK (
    resolved_by = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR (
        public.get_my_role() = 'IT Contractor'
        AND EXISTS (
          SELECT 1 FROM public.complaint_management cm
          WHERE cm.complaint_id = complaint_resolution_history.complaint_id
            AND cm.assigned_to = auth.uid()
        )
      )
    )
  );

-- ---- complaint_feedback ----
CREATE POLICY "feedback_select_by_role"
  ON public.complaint_feedback FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'IT Staff'
  );

CREATE POLICY "feedback_insert_own_complaint"
  ON public.complaint_feedback FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_feedback.complaint_id
        AND c.user_id = auth.uid()
    )
  );

-- ---- reports ----
CREATE POLICY "reports_it_staff_only"
  ON public.reports FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'IT Staff')
  WITH CHECK (public.get_my_role() = 'IT Staff');

-- ============================================================================
-- 6. ROLE GRANTS (Required for authenticated users to reach RLS checks)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.complaints TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.complaint_management TO authenticated;
GRANT SELECT, INSERT ON public.complaint_progress TO authenticated;
GRANT SELECT, INSERT ON public.complaint_resolution_history TO authenticated;
GRANT SELECT, INSERT ON public.complaint_feedback TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT SELECT ON public.v_dashboard_summary TO authenticated;
