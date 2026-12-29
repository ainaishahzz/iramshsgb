-- ============================================================================
-- IRAMS: Align Primary Key Column Names to Official ERD
-- Safe & idempotent: only renames `id` -> `<erd_pk>` when `id` exists and
-- the target ERD column name does NOT exist yet.
--
-- Note: PostgreSQL table names remain lowercase plural for `users`, `assets`,
-- `complaints`, and `reports` (`user` is a PostgreSQL reserved keyword).
-- ============================================================================

DO $$
BEGIN
  -- ASSET: id -> asset_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'assets' AND column_name = 'id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'assets' AND column_name = 'asset_id'
  ) THEN
    ALTER TABLE public.assets RENAME COLUMN id TO asset_id;
  END IF;

  -- COMPLAINT_PROGRESS: id -> progress_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_progress' AND column_name = 'id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_progress' AND column_name = 'progress_id'
  ) THEN
    ALTER TABLE public.complaint_progress RENAME COLUMN id TO progress_id;
  END IF;

  -- COMPLAINT_RESOLUTION_HISTORY: id -> resolution_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_resolution_history' AND column_name = 'id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_resolution_history' AND column_name = 'resolution_id'
  ) THEN
    ALTER TABLE public.complaint_resolution_history RENAME COLUMN id TO resolution_id;
  END IF;

  -- COMPLAINT_FEEDBACK: id -> feedback_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_feedback' AND column_name = 'id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'complaint_feedback' AND column_name = 'feedback_id'
  ) THEN
    ALTER TABLE public.complaint_feedback RENAME COLUMN id TO feedback_id;
  END IF;

  -- REPORT: id -> report_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'report_id'
  ) THEN
    ALTER TABLE public.reports RENAME COLUMN id TO report_id;
  END IF;
END $$;
