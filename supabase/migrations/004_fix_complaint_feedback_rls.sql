-- ============================================================================
-- Fix: Row Level Security (RLS) for public.complaint_feedback
-- 1. Align complaint_id check with live PK column `complaints.complaints_id`
-- 2. Allow both complaint owner (Hospital Staff) and IT Staff to insert feedback
-- 3. Auto-transition complaint status & log progress when feedback is submitted
-- ============================================================================

DROP POLICY IF EXISTS "feedback_insert_own_complaint" ON public.complaint_feedback;

CREATE POLICY "feedback_insert_own_complaint"
  ON public.complaint_feedback FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      public.get_my_role() = 'IT Staff'
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.complaints_id = complaint_feedback.complaint_id
          AND c.user_id = auth.uid()
      )
    )
  );

-- Auto-update complaint status & progress log when verified by complainant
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

  UPDATE public.complaints
  SET status = next_status
  WHERE complaints_id = NEW.complaint_id;

  INSERT INTO public.complaint_progress (complaint_id, updated_by, status, progress_description)
  VALUES (NEW.complaint_id, NEW.user_id, next_status, log_text);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_feedback_inserted ON public.complaint_feedback;
CREATE TRIGGER trg_complaint_feedback_inserted
  AFTER INSERT ON public.complaint_feedback
  FOR EACH ROW EXECUTE FUNCTION public.handle_complaint_feedback_inserted();
