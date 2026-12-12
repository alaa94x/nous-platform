-- 022: Paying partners.
-- Record money paid to a freelancer or supplier against a project cost, reverse it
-- if it was a mistake, and keep the cost's status (To pay / Part paid / Paid) in
-- step with what has actually been paid. Safe to run more than once.

-- Reversed payments must no longer count towards a cost's paid total.
CREATE OR REPLACE FUNCTION public.validate_outgoing_payment_allocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  payment_record public.outgoing_payments%ROWTYPE;
  cost_record public.project_costs%ROWTYPE;
  payment_allocated BIGINT;
  cost_allocated BIGINT;
BEGIN
  SELECT * INTO payment_record FROM public.outgoing_payments WHERE id = NEW.payment_id FOR UPDATE;
  SELECT * INTO cost_record FROM public.project_costs WHERE id = NEW.project_cost_id FOR UPDATE;

  IF payment_record.id IS NULL OR cost_record.id IS NULL THEN
    RAISE EXCEPTION 'Outgoing payment or project cost not found' USING ERRCODE = '23503';
  END IF;
  IF payment_record.status <> 'confirmed' THEN
    RAISE EXCEPTION 'Only confirmed payments may be allocated' USING ERRCODE = '23514';
  END IF;
  IF cost_record.status NOT IN ('approved','partially_paid','paid') THEN
    RAISE EXCEPTION 'Payments may only be allocated to an approved cost' USING ERRCODE = '23514';
  END IF;
  IF payment_record.currency <> cost_record.currency THEN
    RAISE EXCEPTION 'Payment and cost currencies must match' USING ERRCODE = '23514';
  END IF;
  IF payment_record.vendor_id IS NOT NULL AND cost_record.vendor_id IS DISTINCT FROM payment_record.vendor_id THEN
    RAISE EXCEPTION 'Payment and cost partners must match' USING ERRCODE = '23514';
  END IF;

  SELECT COALESCE(sum(a.amount_minor), 0) INTO payment_allocated
  FROM public.outgoing_payment_allocations a
  WHERE a.payment_id = NEW.payment_id AND a.id <> COALESCE(NEW.id, gen_random_uuid());

  SELECT COALESCE(sum(a.amount_minor), 0) INTO cost_allocated
  FROM public.outgoing_payment_allocations a
  JOIN public.outgoing_payments p ON p.id = a.payment_id AND p.status = 'confirmed'
  WHERE a.project_cost_id = NEW.project_cost_id AND a.id <> COALESCE(NEW.id, gen_random_uuid());

  IF payment_allocated + NEW.amount_minor > payment_record.amount_minor THEN
    RAISE EXCEPTION 'Allocations exceed the outgoing payment amount' USING ERRCODE = '23514';
  END IF;
  IF cost_allocated + NEW.amount_minor > cost_record.total_minor THEN
    RAISE EXCEPTION 'That is more than is still owed on this cost' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cost_paid_minor(p_cost_id UUID)
RETURNS BIGINT LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT COALESCE(sum(a.amount_minor), 0)::BIGINT
  FROM public.outgoing_payment_allocations a
  JOIN public.outgoing_payments p ON p.id = a.payment_id AND p.status = 'confirmed'
  WHERE a.project_cost_id = p_cost_id
$$;

-- Moves a cost between To pay / Part paid / Paid from its confirmed payments.
-- Estimates and void costs are left alone.
CREATE OR REPLACE FUNCTION public.settle_cost_status(p_cost_id UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  c public.project_costs%ROWTYPE;
  paid BIGINT;
BEGIN
  SELECT * INTO c FROM public.project_costs WHERE id = p_cost_id FOR UPDATE;
  IF NOT FOUND OR c.status IN ('draft', 'void') THEN RETURN; END IF;
  paid := public.cost_paid_minor(p_cost_id);
  UPDATE public.project_costs SET status = CASE
    WHEN paid >= c.total_minor AND c.total_minor > 0 THEN 'paid'
    WHEN paid > 0 THEN 'partially_paid'
    ELSE 'approved'
  END
  WHERE id = p_cost_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_partner_payment(
  p_cost_id UUID,
  p_amount_minor BIGINT,
  p_payment_date DATE DEFAULT CURRENT_DATE,
  p_method TEXT DEFAULT NULL,
  p_reference TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.project_costs%ROWTYPE;
  owed BIGINT;
  new_payment UUID;
BEGIN
  IF NOT public.current_user_has_permission('vendors.manage') THEN
    RAISE EXCEPTION 'You do not have permission to record partner payments' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO c FROM public.project_costs WHERE id = p_cost_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cost not found' USING ERRCODE = '23503';
  END IF;
  IF c.status = 'void' THEN
    RAISE EXCEPTION 'This cost is void' USING ERRCODE = '23514';
  END IF;
  -- Paying an estimate (or a cost marked Paid by hand) makes it a real, payable cost.
  IF c.status IN ('draft', 'submitted', 'paid') AND public.cost_paid_minor(c.id) = 0 THEN
    UPDATE public.project_costs SET status = 'approved' WHERE id = c.id;
  END IF;

  owed := c.total_minor - public.cost_paid_minor(c.id);
  IF p_amount_minor IS NULL OR p_amount_minor <= 0 THEN
    RAISE EXCEPTION 'Enter an amount above zero' USING ERRCODE = '23514';
  END IF;
  IF p_amount_minor > owed THEN
    RAISE EXCEPTION 'That is more than the % still owed on this cost', to_char(owed / 100.0, 'FM999,999,990.00') USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.outgoing_payments (vendor_id, client_project_id, currency, amount_minor, payment_date, method, reference, status, notes, recorded_by)
  VALUES (c.vendor_id, c.client_project_id, c.currency, p_amount_minor, COALESCE(p_payment_date, CURRENT_DATE), NULLIF(p_method, ''), NULLIF(p_reference, ''), 'confirmed', NULLIF(p_notes, ''), auth.uid())
  RETURNING id INTO new_payment;

  INSERT INTO public.outgoing_payment_allocations (payment_id, project_cost_id, amount_minor, allocated_by)
  VALUES (new_payment, c.id, p_amount_minor, auth.uid());

  PERFORM public.settle_cost_status(c.id);
  RETURN jsonb_build_object('payment_id', new_payment, 'still_owed', owed - p_amount_minor);
END;
$$;

CREATE OR REPLACE FUNCTION public.reverse_partner_payment(p_payment_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cost UUID;
BEGIN
  IF NOT public.current_user_has_permission('vendors.manage') THEN
    RAISE EXCEPTION 'You do not have permission to change partner payments' USING ERRCODE = '42501';
  END IF;
  UPDATE public.outgoing_payments SET status = 'reversed' WHERE id = p_payment_id AND status = 'confirmed';
  FOR cost IN SELECT project_cost_id FROM public.outgoing_payment_allocations WHERE payment_id = p_payment_id LOOP
    PERFORM public.settle_cost_status(cost);
  END LOOP;
  RETURN jsonb_build_object('reversed', true);
END;
$$;

REVOKE ALL ON FUNCTION public.record_partner_payment(UUID, BIGINT, DATE, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reverse_partner_payment(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_partner_payment(UUID, BIGINT, DATE, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_partner_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cost_paid_minor(UUID) TO authenticated;

CREATE INDEX IF NOT EXISTS outgoing_payment_allocations_cost_idx ON public.outgoing_payment_allocations (project_cost_id);
CREATE INDEX IF NOT EXISTS outgoing_payments_vendor_idx ON public.outgoing_payments (vendor_id, payment_date DESC);
