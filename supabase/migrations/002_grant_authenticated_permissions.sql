-- ============================================================================
-- Fix: Grant table/view privileges to Supabase `authenticated` role
-- Note: Row Level Security (RLS) remains strictly enabled on all tables.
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
