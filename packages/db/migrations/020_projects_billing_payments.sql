-- Nous projects, billing and payments
--
-- Adds what the admin needs to run a project from quote to paid:
--   * billing setup on projects (fixed, milestones or monthly retainer)
--   * project milestones that turn into invoices
--   * issuing documents with an official number, status changes, payments
--   * reminders that are created from dates and reach Telegram on their own
--
-- Safe to run more than once. Apply in the Supabase SQL editor.

-- ── Projects ────────────────────────────────────────────────────────────────

ALTER TABLE public.client_projects
  ADD COLUMN IF NOT EXISTS billing_type TEXT NOT NULL DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS contract_value_minor BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retainer_amount_minor BIGINT,
  ADD COLUMN IF NOT EXISTS retainer_day SMALLINT,
  ADD COLUMN IF NOT EXISTS progress_pct SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes TEXT;

DO $$ BEGIN
  ALTER TABLE public.client_projects ADD CONSTRAINT client_projects_billing_type_check
    CHECK (billing_type IN ('fixed', 'milestones', 'retainer'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.client_projects ADD CONSTRAINT client_projects_money_check
    CHECK (contract_value_minor >= 0 AND (retainer_amount_minor IS NULL OR retainer_amount_minor >= 0));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.client_projects ADD CONSTRAINT client_projects_retainer_day_check
    CHECK (retainer_day IS NULL OR retainer_day BETWEEN 1 AND 28);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.client_projects ADD CONSTRAINT client_projects_progress_check
    CHECK (progress_pct BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_project_id   UUID NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  sort_order          INTEGER NOT NULL DEFAULT 0,
  amount_minor        BIGINT NOT NULL DEFAULT 0 CHECK (amount_minor >= 0),
  due_date            DATE,
  status              TEXT NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'ready', 'invoiced', 'paid')),
  invoice_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_milestones_project_idx
  ON public.project_milestones (client_project_id, sort_order);

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS project_milestones_read ON public.project_milestones;
DROP POLICY IF EXISTS project_milestones_write ON public.project_milestones;
CREATE POLICY project_milestones_read ON public.project_milestones FOR SELECT TO authenticated
  USING (public.current_user_has_permission('projects.read'));
CREATE POLICY project_milestones_write ON public.project_milestones FOR ALL TO authenticated
  USING (public.current_user_has_permission('projects.manage'))
  WITH CHECK (public.current_user_has_permission('projects.manage'));

DROP TRIGGER IF EXISTS set_project_milestones_updated_at ON public.project_milestones;
CREATE TRIGGER set_project_milestones_updated_at BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS audit_project_milestones ON public.project_milestones;
CREATE TRIGGER audit_project_milestones AFTER INSERT OR UPDATE OR DELETE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.record_activity();

-- Which month a retainer invoice covers, so a month is never billed twice.
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS billing_period DATE;
CREATE UNIQUE INDEX IF NOT EXISTS documents_retainer_period_unique
  ON public.documents (client_project_id, billing_period)
  WHERE billing_period IS NOT NULL AND status NOT IN ('void', 'cancelled');

-- Reminders created by the system carry a key so they are updated, not duplicated.
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS auto_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS reminders_auto_key_unique ON public.reminders (auto_key);

-- Private storage for generated PDFs. Only the server (service role) reads it.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('documents', 'documents', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- ── Helpers ─────────────────────────────────────────────────────────────────

-- 09:00 in Doha on a given day.
CREATE OR REPLACE FUNCTION public.doha_morning(d DATE)
RETURNS TIMESTAMPTZ LANGUAGE sql IMMUTABLE AS $$
  SELECT (d + TIME '09:00') AT TIME ZONE 'Asia/Qatar';
$$;

-- Mirrors packages/documents/src/lifecycle.ts.
CREATE OR REPLACE FUNCTION public.document_transition_allowed(p_kind public.document_kind, p_from TEXT, p_to TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_kind
    WHEN 'quotation' THEN p_to = ANY (CASE p_from
      WHEN 'draft'           THEN ARRAY['internal_review','cancelled']
      WHEN 'internal_review' THEN ARRAY['draft','approved','cancelled']
      WHEN 'approved'        THEN ARRAY['sent','cancelled']
      WHEN 'sent'            THEN ARRAY['viewed','accepted','rejected','expired','superseded']
      WHEN 'viewed'          THEN ARRAY['accepted','rejected','expired','superseded']
      WHEN 'accepted'        THEN ARRAY['superseded']
      WHEN 'rejected'        THEN ARRAY['superseded']
      WHEN 'expired'         THEN ARRAY['superseded']
      ELSE ARRAY[]::TEXT[] END)
    ELSE p_to = ANY (CASE p_from
      WHEN 'draft'           THEN ARRAY['internal_review','void']
      WHEN 'internal_review' THEN ARRAY['draft','approved','void']
      WHEN 'approved'        THEN ARRAY['issued','void']
      WHEN 'issued'          THEN ARRAY['sent','partially_paid','paid','overdue','void']
      WHEN 'sent'            THEN ARRAY['partially_paid','paid','overdue','void']
      WHEN 'partially_paid'  THEN ARRAY['paid','overdue','void','written_off']
      WHEN 'overdue'         THEN ARRAY['partially_paid','paid','void','written_off']
      ELSE ARRAY[]::TEXT[] END)
  END;
$$;

CREATE OR REPLACE FUNCTION public.document_paid_minor(p_document_id UUID)
RETURNS BIGINT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(sum(a.amount_minor), 0)::BIGINT
  FROM public.invoice_payment_allocations a
  JOIN public.customer_payments p ON p.id = a.payment_id
  WHERE a.document_id = p_document_id AND p.status = 'confirmed';
$$;

-- ── Reminders reach Telegram on their own ───────────────────────────────────
-- Any change to when a reminder is due rebuilds its pending deliveries.

CREATE OR REPLACE FUNCTION public.sync_reminder_deliveries()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  send_at TIMESTAMPTZ;
BEGIN
  UPDATE public.reminder_deliveries
  SET status = 'cancelled'
  WHERE reminder_id = NEW.id AND status = 'pending';

  send_at := CASE
    WHEN NEW.status = 'scheduled' THEN NEW.due_at - NEW.remind_before
    WHEN NEW.status = 'snoozed'   THEN NEW.snoozed_until
  END;
  IF send_at IS NULL THEN RETURN NEW; END IF;

  INSERT INTO public.reminder_deliveries (reminder_id, destination_id, scheduled_for)
  SELECT NEW.id, d.id, send_at
  FROM public.notification_destinations d
  WHERE d.enabled
  ON CONFLICT (reminder_id, destination_id, scheduled_for)
  DO UPDATE SET status = 'pending', last_error = NULL
  WHERE public.reminder_deliveries.status = 'cancelled';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reminders_sync_deliveries ON public.reminders;
CREATE TRIGGER reminders_sync_deliveries
AFTER INSERT OR UPDATE OF due_at, status, snoozed_until, remind_before ON public.reminders
FOR EACH ROW EXECUTE FUNCTION public.sync_reminder_deliveries();

-- Upsert one system reminder. A reminder the user already marked done stays done.
CREATE OR REPLACE FUNCTION public.upsert_auto_reminder(
  p_key TEXT, p_type TEXT, p_title TEXT, p_details TEXT, p_due TIMESTAMPTZ,
  p_customer UUID, p_project UUID, p_document UUID
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_due < now() THEN
    UPDATE public.reminders SET status = 'cancelled', snoozed_until = NULL
    WHERE auto_key = p_key AND status IN ('scheduled', 'snoozed');
    RETURN;
  END IF;
  INSERT INTO public.reminders (
    auto_key, reminder_type, title, details, due_at, remind_before,
    customer_id, client_project_id, document_id
  ) VALUES (p_key, p_type, p_title, p_details, p_due, INTERVAL '0', p_customer, p_project, p_document)
  ON CONFLICT (auto_key) DO UPDATE SET
    title = EXCLUDED.title,
    details = EXCLUDED.details,
    due_at = EXCLUDED.due_at,
    status = CASE WHEN public.reminders.status = 'snoozed' THEN 'snoozed' ELSE 'scheduled' END
  WHERE public.reminders.status <> 'completed';
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_auto_reminders(p_prefix TEXT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.reminders SET status = 'cancelled', snoozed_until = NULL
  WHERE auto_key LIKE p_prefix || '%' AND status IN ('scheduled', 'snoozed');
$$;

-- Follow-ups for you (never sent to the client): before, on and after the due date.
CREATE OR REPLACE FUNCTION public.sync_document_reminders(p_document_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
  who TEXT;
  total BIGINT;
  label TEXT;
  k TEXT := 'doc:' || p_document_id || ':';
BEGIN
  SELECT * INTO d FROM public.documents WHERE id = p_document_id;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT display_name INTO who FROM public.customers WHERE id = d.customer_id;
  SELECT total_minor INTO total FROM public.document_revisions WHERE id = d.current_revision_id;
  label := COALESCE(d.document_number, 'draft') || ' for ' || who || ', '
    || to_char(COALESCE(total, 0) / 100.0, 'FM999,999,990.00') || ' ' || d.currency;

  IF d.kind = 'invoice' AND d.status IN ('issued', 'sent', 'partially_paid', 'overdue') AND d.due_date IS NOT NULL THEN
    PERFORM public.upsert_auto_reminder(k || 'before', 'client_payment_due',
      'Invoice due in 3 days: ' || label, 'Check the client has what they need to pay on time.',
      public.doha_morning(d.due_date - 3), d.customer_id, d.client_project_id, d.id);
    PERFORM public.upsert_auto_reminder(k || 'due', 'client_payment_due',
      'Invoice due today: ' || label, 'If it has not arrived, send a friendly note today.',
      public.doha_morning(d.due_date), d.customer_id, d.client_project_id, d.id);
    PERFORM public.upsert_auto_reminder(k || 'after7', 'client_payment_due',
      'Invoice 7 days late: ' || label, 'Send a firmer follow-up and ask for a payment date.',
      public.doha_morning(d.due_date + 7), d.customer_id, d.client_project_id, d.id);
    PERFORM public.upsert_auto_reminder(k || 'after14', 'client_payment_due',
      'Invoice 14 days late: ' || label, 'Call the client. Messages are no longer enough.',
      public.doha_morning(d.due_date + 14), d.customer_id, d.client_project_id, d.id);
    PERFORM public.upsert_auto_reminder(k || 'after30', 'client_payment_due',
      'Invoice 30 days late: ' || label, 'Escalate: call the decision maker and agree a plan.',
      public.doha_morning(d.due_date + 30), d.customer_id, d.client_project_id, d.id);
  ELSIF d.kind = 'quotation' AND d.status IN ('sent', 'viewed') THEN
    PERFORM public.upsert_auto_reminder(k || 'quote', 'document_follow_up',
      'Follow up on quote ' || label, 'Ask if they have questions and when they expect to decide.',
      public.doha_morning(COALESCE(d.issue_date, CURRENT_DATE) + 5), d.customer_id, d.client_project_id, d.id);
    IF d.valid_until IS NOT NULL THEN
      PERFORM public.upsert_auto_reminder(k || 'expiry', 'document_follow_up',
        'Quote expires in 2 days: ' || label, 'Extend it or ask for a decision.',
        public.doha_morning(d.valid_until - 2), d.customer_id, d.client_project_id, d.id);
    END IF;
  ELSE
    PERFORM public.cancel_auto_reminders(k);
  END IF;
END;
$$;

-- Milestones, delivery dates and retainer billing days.
CREATE OR REPLACE FUNCTION public.sync_project_reminders(p_project_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.client_projects%ROWTYPE;
  who TEXT;
  m RECORD;
  next_bill DATE;
  is_open BOOLEAN;
  k TEXT := 'proj:' || p_project_id || ':';
BEGIN
  SELECT * INTO p FROM public.client_projects WHERE id = p_project_id;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT display_name INTO who FROM public.customers WHERE id = p.customer_id;
  is_open := p.status IN ('planned', 'active');

  IF is_open AND p.target_end_date IS NOT NULL THEN
    PERFORM public.upsert_auto_reminder(k || 'deadline', 'custom',
      'Delivery in 3 days: ' || p.name || ' for ' || who, 'Check what is left and tell the client if the date moves.',
      public.doha_morning(p.target_end_date - 3), p.customer_id, p.id, NULL);
  ELSE
    PERFORM public.cancel_auto_reminders(k || 'deadline');
  END IF;

  FOR m IN SELECT * FROM public.project_milestones WHERE client_project_id = p.id LOOP
    IF is_open AND m.status IN ('upcoming', 'ready') AND m.due_date IS NOT NULL THEN
      PERFORM public.upsert_auto_reminder('ms:' || m.id, 'document_send',
        'Invoice milestone: ' || m.title || ' (' || p.name || ')',
        to_char(m.amount_minor / 100.0, 'FM999,999,990.00') || ' ' || p.currency || ' for ' || who,
        public.doha_morning(m.due_date - 1), p.customer_id, p.id, NULL);
    ELSE
      PERFORM public.cancel_auto_reminders('ms:' || m.id);
    END IF;
  END LOOP;

  IF is_open AND p.billing_type = 'retainer' AND p.retainer_day IS NOT NULL THEN
    next_bill := date_trunc('month', CURRENT_DATE)::DATE + (p.retainer_day - 1);
    WHILE next_bill < CURRENT_DATE OR EXISTS (
      SELECT 1 FROM public.documents
      WHERE client_project_id = p.id AND billing_period = date_trunc('month', next_bill)::DATE
        AND status NOT IN ('void', 'cancelled')
    ) LOOP
      next_bill := (next_bill + INTERVAL '1 month')::DATE;
    END LOOP;
    PERFORM public.cancel_auto_reminders(k || 'retainer:');
    PERFORM public.upsert_auto_reminder(k || 'retainer:' || to_char(next_bill, 'YYYY-MM'), 'document_send',
      'Send the monthly invoice: ' || p.name || ' (' || to_char(next_bill, 'FMMonth YYYY') || ')',
      to_char(COALESCE(p.retainer_amount_minor, 0) / 100.0, 'FM999,999,990.00') || ' ' || p.currency || ' for ' || who,
      public.doha_morning(next_bill), p.customer_id, p.id, NULL);
  ELSE
    PERFORM public.cancel_auto_reminders(k || 'retainer:');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_project_reminders()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF TG_TABLE_NAME = 'project_milestones' THEN
      PERFORM public.cancel_auto_reminders('ms:' || OLD.id);
    END IF;
    RETURN OLD;
  END IF;
  IF TG_TABLE_NAME = 'client_projects' THEN
    PERFORM public.sync_project_reminders(NEW.id);
  ELSE
    PERFORM public.sync_project_reminders(NEW.client_project_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS client_projects_reminders ON public.client_projects;
CREATE TRIGGER client_projects_reminders
AFTER INSERT OR UPDATE OF status, target_end_date, billing_type, retainer_day, retainer_amount_minor, name
ON public.client_projects FOR EACH ROW EXECUTE FUNCTION public.trg_project_reminders();

DROP TRIGGER IF EXISTS project_milestones_reminders ON public.project_milestones;
CREATE TRIGGER project_milestones_reminders
AFTER INSERT OR UPDATE OR DELETE ON public.project_milestones
FOR EACH ROW EXECUTE FUNCTION public.trg_project_reminders();

-- Run daily by the digest job: late invoices become overdue and reminders roll forward.
CREATE OR REPLACE FUNCTION public.refresh_billing_state()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r RECORD;
  changed INTEGER := 0;
BEGIN
  FOR r IN
    SELECT id, status FROM public.documents
    WHERE kind = 'invoice' AND status IN ('issued', 'sent') AND due_date < CURRENT_DATE
  LOOP
    UPDATE public.documents SET status = 'overdue' WHERE id = r.id;
    INSERT INTO public.document_status_events (document_id, from_status, to_status, note)
    VALUES (r.id, r.status, 'overdue', 'Past the due date');
    changed := changed + 1;
  END LOOP;
  FOR r IN SELECT id FROM public.client_projects WHERE status IN ('planned', 'active') LOOP
    PERFORM public.sync_project_reminders(r.id);
  END LOOP;
  RETURN changed;
END;
$$;

-- ── Issuing and status changes ──────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.issue_document(p_document_id UUID, p_mark_sent BOOLEAN DEFAULT false)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
  terms INTEGER;
  doc_number TEXT;
  issued DATE;
  next_status TEXT;
BEGIN
  IF NOT public.current_user_has_permission('documents.issue') THEN
    RAISE EXCEPTION 'You do not have permission to issue documents' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO d FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Document not found' USING ERRCODE = '23503'; END IF;
  IF d.status NOT IN ('draft', 'internal_review', 'approved') THEN
    RAISE EXCEPTION 'This document is already issued' USING ERRCODE = '23514';
  END IF;
  IF d.current_revision_id IS NULL THEN
    RAISE EXCEPTION 'Save the document before issuing it' USING ERRCODE = '23514';
  END IF;

  SELECT payment_terms_days INTO terms FROM public.customers WHERE id = d.customer_id;
  issued := GREATEST(COALESCE(d.issue_date, CURRENT_DATE), CURRENT_DATE);
  doc_number := COALESCE(d.document_number,
    public.next_document_number(d.issuer_profile_id, d.kind, EXTRACT(YEAR FROM issued)::INTEGER));

  next_status := CASE
    WHEN d.kind = 'invoice' THEN CASE WHEN p_mark_sent THEN 'sent' ELSE 'issued' END
    ELSE CASE WHEN p_mark_sent THEN 'sent' ELSE 'approved' END
  END;

  UPDATE public.document_revisions SET is_locked = true, locked_at = now()
  WHERE id = d.current_revision_id AND is_locked = false;

  UPDATE public.documents SET
    document_number = doc_number,
    status = next_status,
    issue_date = issued,
    due_date = CASE WHEN kind = 'invoice'
      THEN GREATEST(COALESCE(due_date, issued + COALESCE(terms, 0)), issued) ELSE due_date END,
    valid_until = CASE WHEN kind = 'quotation'
      THEN GREATEST(COALESCE(valid_until, issued + 30), issued) ELSE valid_until END,
    approved_by = COALESCE(approved_by, auth.uid()),
    approved_at = COALESCE(approved_at, now()),
    issued_by = auth.uid(),
    issued_at = now()
  WHERE id = d.id;

  INSERT INTO public.document_status_events (document_id, from_status, to_status, note, actor_id)
  VALUES (d.id, d.status, next_status, 'Issued as ' || doc_number, auth.uid());

  UPDATE public.project_milestones SET status = 'invoiced'
  WHERE invoice_document_id = d.id AND status IN ('upcoming', 'ready');

  PERFORM public.sync_document_reminders(d.id);
  RETURN jsonb_build_object('number', doc_number, 'status', next_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_document_status(p_document_id UUID, p_status TEXT, p_note TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
BEGIN
  IF NOT public.current_user_has_permission('documents.manage') THEN
    RAISE EXCEPTION 'You do not have permission to change documents' USING ERRCODE = '42501';
  END IF;
  IF p_status IN ('paid', 'partially_paid') THEN
    RAISE EXCEPTION 'Record a payment to mark an invoice paid' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO d FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Document not found' USING ERRCODE = '23503'; END IF;
  IF d.status = p_status THEN RETURN jsonb_build_object('status', p_status); END IF;
  IF NOT public.document_transition_allowed(d.kind, d.status, p_status) THEN
    RAISE EXCEPTION 'This % cannot move from % to %', d.kind, d.status, p_status USING ERRCODE = '23514';
  END IF;

  UPDATE public.documents SET status = p_status WHERE id = d.id;
  INSERT INTO public.document_status_events (document_id, from_status, to_status, note, actor_id)
  VALUES (d.id, d.status, p_status, NULLIF(trim(p_note), ''), auth.uid());

  IF p_status IN ('void', 'cancelled') THEN
    UPDATE public.project_milestones SET status = 'ready', invoice_document_id = NULL
    WHERE invoice_document_id = d.id;
  END IF;

  PERFORM public.sync_document_reminders(d.id);
  RETURN jsonb_build_object('status', p_status);
END;
$$;

-- Throw away a draft that was never issued.
CREATE OR REPLACE FUNCTION public.delete_document_draft(p_document_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
BEGIN
  IF NOT public.current_user_has_permission('documents.manage') THEN
    RAISE EXCEPTION 'You do not have permission to delete documents' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO d FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF d.status <> 'draft' OR d.document_number IS NOT NULL THEN
    RAISE EXCEPTION 'Only unissued drafts can be deleted. Void or cancel it instead.' USING ERRCODE = '23514';
  END IF;

  UPDATE public.project_milestones SET invoice_document_id = NULL WHERE invoice_document_id = d.id;
  DELETE FROM public.reminders WHERE document_id = d.id;
  UPDATE public.documents SET current_revision_id = NULL WHERE id = d.id;
  DELETE FROM public.document_status_events WHERE document_id = d.id;
  DELETE FROM public.document_approvals WHERE document_id = d.id;
  DELETE FROM public.document_line_items WHERE revision_id IN (SELECT id FROM public.document_revisions WHERE document_id = d.id);
  DELETE FROM public.document_revision_sections WHERE revision_id IN (SELECT id FROM public.document_revisions WHERE document_id = d.id);
  DELETE FROM public.document_revisions WHERE document_id = d.id;
  DELETE FROM public.documents WHERE id = d.id;
END;
$$;

-- ── Payments ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.settle_invoice_status(p_document_id UUID, p_note TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
  total BIGINT;
  paid BIGINT;
  next_status TEXT;
BEGIN
  SELECT * INTO d FROM public.documents WHERE id = p_document_id FOR UPDATE;
  SELECT total_minor INTO total FROM public.document_revisions WHERE id = d.current_revision_id;
  paid := public.document_paid_minor(d.id);

  next_status := CASE
    WHEN paid >= total AND total > 0 THEN 'paid'
    WHEN paid > 0 THEN 'partially_paid'
    WHEN d.due_date < CURRENT_DATE THEN 'overdue'
    ELSE 'sent'
  END;

  IF next_status <> d.status THEN
    UPDATE public.documents SET status = next_status WHERE id = d.id;
    INSERT INTO public.document_status_events (document_id, from_status, to_status, note, actor_id)
    VALUES (d.id, d.status, next_status, p_note, auth.uid());
  END IF;

  UPDATE public.project_milestones
  SET status = CASE WHEN next_status = 'paid' THEN 'paid' ELSE 'invoiced' END
  WHERE invoice_document_id = d.id;

  IF next_status = 'paid' THEN
    UPDATE public.reminders SET status = 'completed', completed_at = now(), snoozed_until = NULL
    WHERE document_id = d.id AND status IN ('scheduled', 'snoozed');
  ELSE
    PERFORM public.sync_document_reminders(d.id);
  END IF;
  RETURN next_status;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_payment(
  p_document_id UUID,
  p_amount_minor BIGINT,
  p_payment_date DATE DEFAULT CURRENT_DATE,
  p_method TEXT DEFAULT NULL,
  p_reference TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d public.documents%ROWTYPE;
  total BIGINT;
  balance BIGINT;
  payment_id UUID;
  next_status TEXT;
BEGIN
  IF NOT public.current_user_has_permission('payments.manage') THEN
    RAISE EXCEPTION 'You do not have permission to record payments' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO d FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND OR d.kind <> 'invoice' THEN
    RAISE EXCEPTION 'Payments can only be recorded on invoices' USING ERRCODE = '23514';
  END IF;
  IF d.status NOT IN ('issued', 'sent', 'partially_paid', 'overdue') THEN
    RAISE EXCEPTION 'Issue the invoice before recording a payment' USING ERRCODE = '23514';
  END IF;

  SELECT total_minor INTO total FROM public.document_revisions WHERE id = d.current_revision_id;
  balance := total - public.document_paid_minor(d.id);
  IF p_amount_minor IS NULL OR p_amount_minor <= 0 THEN
    RAISE EXCEPTION 'Enter an amount above zero' USING ERRCODE = '23514';
  END IF;
  IF p_amount_minor > balance THEN
    RAISE EXCEPTION 'That is more than the % still owed', to_char(balance / 100.0, 'FM999,999,990.00') USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.customer_payments (
    customer_id, client_project_id, currency, amount_minor, payment_date,
    method, reference, status, notes, recorded_by
  ) VALUES (
    d.customer_id, d.client_project_id, d.currency, p_amount_minor, COALESCE(p_payment_date, CURRENT_DATE),
    NULLIF(trim(p_method), ''), NULLIF(trim(p_reference), ''), 'confirmed', NULLIF(trim(p_notes), ''), auth.uid()
  ) RETURNING id INTO payment_id;

  INSERT INTO public.invoice_payment_allocations (payment_id, document_id, amount_minor, allocated_by)
  VALUES (payment_id, d.id, p_amount_minor, auth.uid());

  next_status := public.settle_invoice_status(d.id,
    'Payment of ' || to_char(p_amount_minor / 100.0, 'FM999,999,990.00') || ' ' || d.currency);

  RETURN jsonb_build_object('paymentId', payment_id, 'status', next_status,
    'balanceMinor', balance - p_amount_minor);
END;
$$;

-- Undo a payment recorded by mistake.
CREATE OR REPLACE FUNCTION public.reverse_payment(p_payment_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  doc UUID;
  docs UUID[];
BEGIN
  IF NOT public.current_user_has_permission('payments.manage') THEN
    RAISE EXCEPTION 'You do not have permission to change payments' USING ERRCODE = '42501';
  END IF;
  docs := ARRAY(SELECT document_id FROM public.invoice_payment_allocations WHERE payment_id = p_payment_id);
  DELETE FROM public.invoice_payment_allocations WHERE payment_id = p_payment_id;
  UPDATE public.customer_payments SET status = 'reversed' WHERE id = p_payment_id AND status = 'confirmed';
  FOREACH doc IN ARRAY docs LOOP
    PERFORM public.settle_invoice_status(doc, 'Payment reversed');
  END LOOP;
  RETURN jsonb_build_object('reversed', true);
END;
$$;

-- ── Creating invoices from a quote, a milestone or a retainer month ────────

CREATE OR REPLACE FUNCTION public.create_invoice_from_quote(p_quote_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  q public.documents%ROWTYPE;
  src public.document_revisions%ROWTYPE;
  tpl UUID;
  terms INTEGER;
  new_doc UUID;
  new_rev UUID;
BEGIN
  IF NOT public.current_user_has_permission('documents.manage') THEN
    RAISE EXCEPTION 'You do not have permission to create documents' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO q FROM public.documents WHERE id = p_quote_id;
  IF NOT FOUND OR q.kind <> 'quotation' THEN
    RAISE EXCEPTION 'Quote not found' USING ERRCODE = '23503';
  END IF;
  SELECT * INTO src FROM public.document_revisions WHERE id = q.current_revision_id;

  SELECT dtv.id INTO tpl
  FROM public.document_template_versions dtv
  JOIN public.document_templates dt ON dt.id = dtv.template_id
  WHERE dt.kind = 'invoice' AND dt.state = 'published' AND dtv.is_published
  ORDER BY dtv.version_number DESC LIMIT 1;
  IF tpl IS NULL THEN RAISE EXCEPTION 'No published invoice template' USING ERRCODE = '23503'; END IF;

  SELECT payment_terms_days INTO terms FROM public.customers WHERE id = q.customer_id;

  INSERT INTO public.documents (
    kind, issuer_profile_id, payment_account_id, customer_id, customer_contact_id,
    client_project_id, source_document_id, status, currency, issue_date, due_date, created_by
  ) VALUES (
    'invoice', q.issuer_profile_id, q.payment_account_id, q.customer_id, q.customer_contact_id,
    q.client_project_id, q.id, 'draft', q.currency, CURRENT_DATE, CURRENT_DATE + COALESCE(terms, 0), auth.uid()
  ) RETURNING id INTO new_doc;

  INSERT INTO public.document_revisions (
    document_id, revision_number, template_version_id, title, subtitle,
    customer_snapshot, issuer_snapshot, project_snapshot, content_data, terms_data, calculation_data,
    subtotal_minor, line_discount_minor, document_discount_minor, tax_minor, total_minor, change_note, created_by
  ) VALUES (
    new_doc, 1, tpl, src.title, src.subtitle,
    src.customer_snapshot, src.issuer_snapshot, src.project_snapshot, src.content_data, src.terms_data, src.calculation_data,
    src.subtotal_minor, src.line_discount_minor, src.document_discount_minor, src.tax_minor, src.total_minor,
    'Created from quote ' || COALESCE(q.document_number, ''), auth.uid()
  ) RETURNING id INTO new_rev;

  INSERT INTO public.document_line_items (
    revision_id, sort_order, line_type, title, description, quantity, unit_price_minor,
    discount_type, discount_value, tax_rate, subtotal_minor, discount_minor, tax_minor, total_minor, metadata
  )
  SELECT new_rev, sort_order, line_type, title, description, quantity, unit_price_minor,
    discount_type, discount_value, tax_rate, subtotal_minor, discount_minor, tax_minor, total_minor, metadata
  FROM public.document_line_items WHERE revision_id = src.id;

  INSERT INTO public.document_revision_sections (
    revision_id, section_key, block_type, heading, content, sort_order, is_visible, page_break_before
  )
  SELECT new_rev, section_key, block_type, heading, content, sort_order, is_visible, page_break_before
  FROM public.document_revision_sections WHERE revision_id = src.id;

  UPDATE public.documents SET current_revision_id = new_rev WHERE id = new_doc;
  RETURN new_doc;
END;
$$;

-- One-line invoice for a project: a milestone, a retainer month, or any amount.
CREATE OR REPLACE FUNCTION public.create_project_invoice(
  p_project_id UUID,
  p_milestone_id UUID DEFAULT NULL,
  p_period DATE DEFAULT NULL,
  p_amount_minor BIGINT DEFAULT NULL,
  p_line_title TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.client_projects%ROWTYPE;
  m public.project_milestones%ROWTYPE;
  tpl UUID;
  issuer UUID;
  account UUID;
  terms INTEGER;
  amount BIGINT;
  line_title TEXT;
  due DATE;
  bill_period DATE;
  calc JSONB;
  new_doc UUID;
  new_rev UUID;
BEGIN
  IF NOT public.current_user_has_permission('documents.manage') THEN
    RAISE EXCEPTION 'You do not have permission to create documents' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO p FROM public.client_projects WHERE id = p_project_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Project not found' USING ERRCODE = '23503'; END IF;

  SELECT payment_terms_days INTO terms FROM public.customers WHERE id = p.customer_id;
  due := CURRENT_DATE + COALESCE(terms, 0);

  IF p_milestone_id IS NOT NULL THEN
    SELECT * INTO m FROM public.project_milestones WHERE id = p_milestone_id AND client_project_id = p.id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Milestone not found' USING ERRCODE = '23503'; END IF;
    IF m.invoice_document_id IS NOT NULL THEN RETURN m.invoice_document_id; END IF;
    amount := m.amount_minor;
    line_title := m.title;
  ELSIF p_period IS NOT NULL THEN
    bill_period := date_trunc('month', p_period)::DATE;
    SELECT id INTO new_doc FROM public.documents
    WHERE client_project_id = p.id AND billing_period = bill_period AND status NOT IN ('void', 'cancelled');
    IF new_doc IS NOT NULL THEN RETURN new_doc; END IF;
    amount := COALESCE(p_amount_minor, p.retainer_amount_minor, 0);
    line_title := 'Monthly retainer, ' || to_char(bill_period, 'FMMonth YYYY');
  ELSE
    amount := COALESCE(p_amount_minor, 0);
    line_title := COALESCE(NULLIF(trim(p_line_title), ''), p.name);
  END IF;
  IF amount <= 0 THEN RAISE EXCEPTION 'Set an amount above zero first' USING ERRCODE = '23514'; END IF;

  SELECT id INTO issuer FROM public.issuer_profiles WHERE active ORDER BY is_default DESC, created_at LIMIT 1;
  SELECT id INTO account FROM public.payment_accounts WHERE active ORDER BY is_default DESC, created_at LIMIT 1;
  IF issuer IS NULL THEN RAISE EXCEPTION 'Add your company details in Documents first' USING ERRCODE = '23503'; END IF;

  SELECT dtv.id INTO tpl
  FROM public.document_template_versions dtv
  JOIN public.document_templates dt ON dt.id = dtv.template_id
  WHERE dt.kind = 'invoice' AND dt.state = 'published' AND dtv.is_published
  ORDER BY dtv.version_number DESC LIMIT 1;
  IF tpl IS NULL THEN RAISE EXCEPTION 'No published invoice template' USING ERRCODE = '23503'; END IF;

  calc := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object(
      'type', 'charge', 'title', line_title, 'quantity', 1, 'unitPriceMinor', amount,
      'subtotalMinor', amount, 'discountMinor', 0, 'taxMinor', 0, 'totalMinor', amount)),
    'subtotalMinor', amount, 'lineDiscountMinor', 0, 'documentDiscountMinor', 0,
    'taxMinor', 0, 'totalMinor', amount);

  INSERT INTO public.documents (
    kind, issuer_profile_id, payment_account_id, customer_id, client_project_id,
    status, currency, issue_date, due_date, billing_period, created_by
  ) VALUES (
    'invoice', issuer, account, p.customer_id, p.id,
    'draft', p.currency, CURRENT_DATE, GREATEST(COALESCE(m.due_date, due), CURRENT_DATE), bill_period, auth.uid()
  ) RETURNING id INTO new_doc;

  INSERT INTO public.document_revisions (
    document_id, revision_number, template_version_id, title, subtitle,
    customer_snapshot, issuer_snapshot, project_snapshot, content_data, calculation_data,
    subtotal_minor, total_minor, change_note, created_by
  )
  SELECT new_doc, 1, tpl, p.name, line_title, to_jsonb(c), to_jsonb(i), to_jsonb(p),
    jsonb_build_object('sections', '[]'::jsonb), calc, amount, amount, 'Created from project', auth.uid()
  FROM public.customers c, public.issuer_profiles i
  WHERE c.id = p.customer_id AND i.id = issuer
  RETURNING id INTO new_rev;

  INSERT INTO public.document_line_items (
    revision_id, sort_order, line_type, title, quantity, unit_price_minor,
    discount_value, tax_rate, subtotal_minor, discount_minor, tax_minor, total_minor, metadata
  ) VALUES (new_rev, 0, 'charge', line_title, 1, amount, 0, 0, amount, 0, 0, amount, '{}'::jsonb);

  UPDATE public.documents SET current_revision_id = new_rev WHERE id = new_doc;

  IF p_milestone_id IS NOT NULL THEN
    UPDATE public.project_milestones SET invoice_document_id = new_doc, status = 'ready' WHERE id = m.id;
  END IF;
  IF bill_period IS NOT NULL THEN
    PERFORM public.sync_project_reminders(p.id);
  END IF;
  RETURN new_doc;
END;
$$;

-- ── Access ──────────────────────────────────────────────────────────────────

REVOKE ALL ON FUNCTION public.document_paid_minor(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.document_paid_minor(UUID) TO authenticated;
REVOKE ALL ON FUNCTION public.upsert_auto_reminder(TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_auto_reminders(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_document_reminders(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_project_reminders(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.settle_invoice_status(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refresh_billing_state() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.refresh_billing_state() TO service_role;

REVOKE ALL ON FUNCTION public.issue_document(UUID, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_document_status(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_document_draft(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_payment(UUID, BIGINT, DATE, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reverse_payment(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_invoice_from_quote(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_project_invoice(UUID, UUID, DATE, BIGINT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_document(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_document_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_document_draft(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_payment(UUID, BIGINT, DATE, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invoice_from_quote(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_project_invoice(UUID, UUID, DATE, BIGINT, TEXT) TO authenticated;

-- Bring existing issued documents and projects into the reminder system once.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.documents WHERE status NOT IN ('draft') LOOP
    PERFORM public.sync_document_reminders(r.id);
  END LOOP;
  FOR r IN SELECT id FROM public.client_projects LOOP
    PERFORM public.sync_project_reminders(r.id);
  END LOOP;
END $$;
