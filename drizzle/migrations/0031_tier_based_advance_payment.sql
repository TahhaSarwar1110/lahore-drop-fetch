
CREATE TABLE public.advance_payment_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled boolean NOT NULL DEFAULT true,
  tiers jsonb NOT NULL,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.advance_payment_settings TO authenticated;
GRANT ALL ON public.advance_payment_settings TO service_role;
ALTER TABLE public.advance_payment_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can view advance settings" ON public.advance_payment_settings FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'manager')));
INSERT INTO public.advance_payment_settings(enabled,tiers) VALUES (true,
 '[{"min":3500,"max":10000,"percent":30},{"min":10001,"max":20000,"percent":40},{"min":20001,"max":50000,"percent":50},{"min":50001,"max":null,"percent":60}]');

CREATE TABLE public.advance_payment_setting_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.advance_payment_setting_events TO authenticated;
GRANT ALL ON public.advance_payment_setting_events TO service_role;
ALTER TABLE public.advance_payment_setting_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can view advance setting history" ON public.advance_payment_setting_events FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'manager')));
CREATE INDEX advance_payment_setting_events_created_idx ON public.advance_payment_setting_events (created_at DESC);

ALTER TABLE public.orders
  ADD COLUMN agreed_amount_pkr integer,
  ADD COLUMN advance_percent numeric(5,2),
  ADD COLUMN advance_tier_label text,
  ADD COLUMN advance_required_pkr integer,
  ADD COLUMN advance_override_percent numeric(5,2),
  ADD COLUMN advance_override_reason text,
  ADD COLUMN advance_override_by uuid,
  ADD COLUMN advance_override_at timestamptz,
  ADD COLUMN delivery_override_reason text,
  ADD COLUMN delivery_override_by uuid,
  ADD COLUMN delivery_override_at timestamptz,
  ADD COLUMN payment_stage text;

ALTER TABLE public.order_payment_proofs
  ADD COLUMN payment_type text NOT NULL DEFAULT 'payment',
  ADD COLUMN payment_method text,
  ADD COLUMN transaction_reference text;

-- Pure calculation, testable
CREATE OR REPLACE FUNCTION public.advance_for_amount(p_tiers jsonb, p_amount integer)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE t jsonb; i integer := 0; v_pick jsonb; v_idx integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 OR p_tiers IS NULL OR jsonb_array_length(p_tiers)=0 THEN RETURN NULL; END IF;
  FOR t IN SELECT value FROM jsonb_array_elements(p_tiers) ORDER BY (value->>'min')::integer LOOP
    i := i + 1;
    IF v_pick IS NULL THEN v_pick := t; v_idx := i; END IF; -- below first tier uses first tier
    IF p_amount >= (t->>'min')::integer THEN v_pick := t; v_idx := i; END IF;
  END LOOP;
  RETURN jsonb_build_object('percent',(v_pick->>'percent')::numeric,'tier_label','Tier '||v_idx,
    'required_pkr', ROUND(p_amount * (v_pick->>'percent')::numeric / 100)::integer);
END $$;

CREATE OR REPLACE FUNCTION public.validate_advance_tiers(p_tiers jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE t jsonb; v_prev_max integer; v_first boolean := true; v_n integer; i integer := 0; v_min integer; v_max integer; v_pct numeric;
BEGIN
  IF p_tiers IS NULL OR jsonb_typeof(p_tiers) <> 'array' OR jsonb_array_length(p_tiers)=0 THEN
    RAISE EXCEPTION 'At least one advance tier is required' USING ERRCODE='22023'; END IF;
  v_n := jsonb_array_length(p_tiers);
  FOR t IN SELECT value FROM jsonb_array_elements(p_tiers) ORDER BY (value->>'min')::integer LOOP
    i := i + 1;
    v_min := (t->>'min')::integer; v_pct := (t->>'percent')::numeric;
    v_max := CASE WHEN t->'max' IS NULL OR jsonb_typeof(t->'max')='null' THEN NULL ELSE (t->>'max')::integer END;
    IF v_min IS NULL OR v_min < 0 THEN RAISE EXCEPTION 'Tier % needs a minimum of 0 or more', i USING ERRCODE='22023'; END IF;
    IF v_pct IS NULL OR v_pct <= 0 OR v_pct > 100 THEN RAISE EXCEPTION 'Tier % percentage must be above 0%% and at most 100%%', i USING ERRCODE='22023'; END IF;
    IF NOT v_first AND v_min <> v_prev_max + 1 THEN RAISE EXCEPTION 'Tier % must start at Rs. % (no gaps or overlaps)', i, v_prev_max + 1 USING ERRCODE='22023'; END IF;
    IF i < v_n AND v_max IS NULL THEN RAISE EXCEPTION 'Only the last tier can be open-ended' USING ERRCODE='22023'; END IF;
    IF i = v_n AND v_max IS NOT NULL THEN RAISE EXCEPTION 'The last tier must have no maximum' USING ERRCODE='22023'; END IF;
    IF v_max IS NOT NULL AND v_max < v_min THEN RAISE EXCEPTION 'Tier % maximum must be at least its minimum', i USING ERRCODE='22023'; END IF;
    v_prev_max := v_max; v_first := false;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.calculate_advance(p_amount integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN s.enabled THEN public.advance_for_amount(s.tiers, p_amount) END FROM public.advance_payment_settings s WHERE s.id
$$;
REVOKE EXECUTE ON FUNCTION public.calculate_advance(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.calculate_advance(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_advance_payment_settings(p_enabled boolean, p_tiers jsonb)
RETURNS public.advance_payment_settings LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_old public.advance_payment_settings%ROWTYPE; v_new public.advance_payment_settings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Only admins can change advance payment settings' USING ERRCODE='42501'; END IF;
  IF p_enabled IS NULL THEN RAISE EXCEPTION 'Choose whether advance payment is on' USING ERRCODE='22023'; END IF;
  PERFORM public.validate_advance_tiers(p_tiers);
  SELECT * INTO v_old FROM public.advance_payment_settings WHERE id FOR UPDATE;
  UPDATE public.advance_payment_settings SET enabled=p_enabled,
    tiers=(SELECT jsonb_agg(jsonb_build_object('min',(v->>'min')::integer,'max',CASE WHEN jsonb_typeof(v->'max') IN ('number','string') THEN (v->>'max')::integer END,'percent',(v->>'percent')::numeric) ORDER BY (v->>'min')::integer) FROM jsonb_array_elements(p_tiers) v),
    updated_by=auth.uid(), updated_at=now() WHERE id RETURNING * INTO v_new;
  INSERT INTO public.advance_payment_setting_events(actor_id,old_value,new_value)
  VALUES (auth.uid(), jsonb_build_object('enabled',v_old.enabled,'tiers',v_old.tiers), jsonb_build_object('enabled',v_new.enabled,'tiers',v_new.tiers));
  RETURN v_new;
END $$;
REVOKE EXECUTE ON FUNCTION public.update_advance_payment_settings(boolean,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.update_advance_payment_settings(boolean,jsonb) TO authenticated, service_role;

-- Freeze advance terms when the order is confirmed; refresh while the advance is not yet covered
CREATE OR REPLACE FUNCTION public.freeze_order_advance()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_calc jsonb; v_agreed integer;
BEGIN
  v_agreed := CASE WHEN NEW.order_total_pkr IS NULL THEN NULL ELSE NEW.order_total_pkr + ROUND(COALESCE(NEW.delivery_charges,0))::integer END;
  IF NEW.advance_required_pkr IS NULL THEN
    IF NEW.status = 'Order Confirmed' AND OLD.status IS DISTINCT FROM 'Order Confirmed' AND COALESCE(v_agreed,0) > 0 THEN
      v_calc := public.calculate_advance(v_agreed);
      IF v_calc IS NOT NULL THEN
        NEW.agreed_amount_pkr := v_agreed;
        NEW.advance_percent := (v_calc->>'percent')::numeric;
        NEW.advance_tier_label := v_calc->>'tier_label';
        NEW.advance_required_pkr := (v_calc->>'required_pkr')::integer;
        INSERT INTO public.order_financial_events(order_id,event_type,actor_id,new_value)
        VALUES (NEW.id,'advance_requested',auth.uid(),jsonb_build_object('agreed_amount_pkr',v_agreed,'advance_percent',NEW.advance_percent,'advance_required_pkr',NEW.advance_required_pkr,'tier',NEW.advance_tier_label));
      END IF;
    END IF;
  ELSIF v_agreed IS DISTINCT FROM OLD.agreed_amount_pkr AND COALESCE(v_agreed,0) > 0
        AND COALESCE(OLD.paid_amount_pkr,0) < OLD.advance_required_pkr THEN
    NEW.agreed_amount_pkr := v_agreed;
    NEW.advance_required_pkr := ROUND(v_agreed * NEW.advance_percent / 100)::integer;
    INSERT INTO public.order_financial_events(order_id,event_type,actor_id,old_value,new_value)
    VALUES (NEW.id,'advance_recalculated',auth.uid(),jsonb_build_object('agreed_amount_pkr',OLD.agreed_amount_pkr,'advance_required_pkr',OLD.advance_required_pkr),jsonb_build_object('agreed_amount_pkr',v_agreed,'advance_required_pkr',NEW.advance_required_pkr));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER aa_freeze_order_advance BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.freeze_order_advance();

-- Payment stage derived on every write
CREATE OR REPLACE FUNCTION public.derive_payment_stage(o public.orders)
RETURNS text LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE v_paid integer := COALESCE(o.paid_amount_pkr,0);
  v_pending boolean := o.payment_status='submitted' AND o.payment_verification='pending';
BEGIN
  IF o.refund_status = 'completed' THEN RETURN 'refunded'; END IF;
  IF o.expense_status = 'verified' AND o.shopping_expense_pkr IS NOT NULL THEN
    IF COALESCE(o.customer_balance_pkr,0) > 0 THEN RETURN 'refund_pending'; END IF;
    IF COALESCE(o.customer_balance_pkr,0) < 0 THEN RETURN CASE WHEN v_pending THEN 'remaining_submitted' ELSE 'awaiting_remaining' END; END IF;
    RETURN 'fully_paid';
  END IF;
  IF o.status = 'Cancelled' THEN RETURN CASE WHEN v_paid > 0 THEN 'refund_pending' ELSE 'not_required' END; END IF;
  IF o.advance_required_pkr IS NOT NULL THEN
    IF v_paid >= COALESCE(o.agreed_amount_pkr, o.advance_required_pkr) THEN RETURN 'fully_paid'; END IF;
    IF v_paid >= o.advance_required_pkr THEN RETURN 'advance_verified'; END IF;
    IF v_pending THEN RETURN 'advance_submitted'; END IF;
    RETURN CASE WHEN v_paid > 0 THEN 'partially_paid' ELSE 'awaiting_advance' END;
  END IF;
  IF o.order_total_pkr IS NULL OR o.confirmed_at IS NULL THEN RETURN 'not_required'; END IF;
  IF v_paid >= o.order_total_pkr + ROUND(COALESCE(o.delivery_charges,0))::integer THEN RETURN 'fully_paid'; END IF;
  IF v_pending THEN RETURN 'payment_submitted'; END IF;
  RETURN CASE WHEN v_paid > 0 THEN 'partially_paid' ELSE 'awaiting_payment' END;
END $$;

CREATE OR REPLACE FUNCTION public.set_payment_stage()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.payment_stage := public.derive_payment_stage(NEW); RETURN NEW; END $$;
CREATE TRIGGER zzzz_set_payment_stage BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_payment_stage();

-- Rider assignment requires the verified advance
CREATE OR REPLACE FUNCTION public.enforce_advance_before_assignment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = NEW.order_id;
  IF o.advance_required_pkr IS NOT NULL AND COALESCE(o.paid_amount_pkr,0) < o.advance_required_pkr THEN
    RAISE EXCEPTION 'Rider cannot be assigned until the advance of Rs. % is verified', o.advance_required_pkr USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enforce_advance_before_assignment BEFORE INSERT ON public.order_assignments FOR EACH ROW EXECUTE FUNCTION public.enforce_advance_before_assignment();

-- Admin per-order override
CREATE OR REPLACE FUNCTION public.admin_override_advance(p_order_id uuid, p_percent numeric, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE; v_req integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Only admins can override the advance' USING ERRCODE='42501'; END IF;
  IF p_percent IS NULL OR p_percent <= 0 OR p_percent > 100 THEN RAISE EXCEPTION 'Percentage must be above 0%% and at most 100%%' USING ERRCODE='22023'; END IF;
  IF COALESCE(btrim(p_reason),'') = '' THEN RAISE EXCEPTION 'A reason is required' USING ERRCODE='22023'; END IF;
  SELECT * INTO o FROM public.orders WHERE id=p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found' USING ERRCODE='P0002'; END IF;
  IF o.advance_required_pkr IS NULL THEN RAISE EXCEPTION 'The advance is set when the manager confirms the order' USING ERRCODE='22023'; END IF;
  IF o.status IN ('Delivered','Cancelled') OR o.expense_status='verified' THEN RAISE EXCEPTION 'The advance can no longer be changed for this order' USING ERRCODE='22023'; END IF;
  v_req := ROUND(o.agreed_amount_pkr * p_percent / 100)::integer;
  IF COALESCE(o.paid_amount_pkr,0) >= o.advance_required_pkr AND COALESCE(o.paid_amount_pkr,0) < v_req THEN
    RAISE EXCEPTION 'The advance is already verified; the new advance would not be covered' USING ERRCODE='22023'; END IF;
  UPDATE public.orders SET advance_percent=p_percent, advance_override_percent=p_percent, advance_required_pkr=v_req,
    advance_override_reason=btrim(p_reason), advance_override_by=auth.uid(), advance_override_at=now() WHERE id=p_order_id;
  INSERT INTO public.order_financial_events(order_id,event_type,actor_id,old_value,new_value,note)
  VALUES (p_order_id,'advance_overridden',auth.uid(),jsonb_build_object('advance_percent',o.advance_percent,'advance_required_pkr',o.advance_required_pkr),jsonb_build_object('advance_percent',p_percent,'advance_required_pkr',v_req),btrim(p_reason));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_override_advance(uuid,numeric,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_override_advance(uuid,numeric,text) TO authenticated, service_role;

-- Admin audited delivery override
CREATE OR REPLACE FUNCTION public.admin_override_delivery(p_order_id uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Only admins can authorise delivery' USING ERRCODE='42501'; END IF;
  IF COALESCE(btrim(p_reason),'') = '' THEN RAISE EXCEPTION 'A reason is required' USING ERRCODE='22023'; END IF;
  SELECT * INTO o FROM public.orders WHERE id=p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found' USING ERRCODE='P0002'; END IF;
  IF o.status IN ('Delivered','Cancelled') THEN RAISE EXCEPTION 'This order is closed' USING ERRCODE='22023'; END IF;
  UPDATE public.orders SET delivery_override_reason=btrim(p_reason), delivery_override_by=auth.uid(), delivery_override_at=now() WHERE id=p_order_id;
  INSERT INTO public.order_financial_events(order_id,event_type,actor_id,new_value,note)
  VALUES (p_order_id,'delivery_override',auth.uid(),jsonb_build_object('customer_balance_pkr',o.customer_balance_pkr),btrim(p_reason));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_override_delivery(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_override_delivery(uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.enforce_settlement_before_delivery()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.expense_status = 'verified' AND NEW.shopping_expense_pkr IS NOT NULL THEN
    NEW.customer_balance_pkr := COALESCE(NEW.paid_amount_pkr, 0) - public.order_settlement_total(NEW.shopping_expense_pkr, NEW.additional_charges, NEW.delivery_charges);
    IF NEW.customer_balance_pkr > 0 AND NEW.refund_status = 'none' THEN NEW.refund_status := 'pending';
    ELSIF NEW.customer_balance_pkr <= 0 AND NEW.refund_status = 'pending' THEN NEW.refund_status := 'none'; END IF;
    IF NEW.customer_balance_pkr < 0 AND NEW.payment_verification = 'verified' THEN NEW.payment_status := 'pending'; END IF;
  END IF;
  IF NEW.status IN ('In Delivery', 'Delivered') AND NEW.status IS DISTINCT FROM OLD.status AND NEW.order_total_pkr IS NOT NULL
     AND NEW.delivery_override_at IS NULL THEN
    IF NEW.expense_status IS DISTINCT FROM 'verified' THEN
      RAISE EXCEPTION 'Delivery blocked: shopping expense must be verified first' USING ERRCODE = '42501'; END IF;
    IF NEW.customer_balance_pkr < 0 THEN
      RAISE EXCEPTION 'Delivery blocked: customer must pay the remaining amount first' USING ERRCODE = '42501'; END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_ready_before_delivery()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('In Delivery','Delivered') AND NEW.status IS DISTINCT FROM OLD.status
     AND NEW.order_total_pkr IS NOT NULL AND NEW.ready_for_delivery_at IS NULL AND NEW.delivery_override_at IS NULL
     AND NOT (NEW.expense_status='verified' AND COALESCE(NEW.customer_balance_pkr,0) > 0) THEN
    RAISE EXCEPTION 'Delivery blocked: the manager must mark the order Ready for Delivery first' USING ERRCODE='42501';
  END IF;
  IF NEW.status='Delivered' AND OLD.status IS DISTINCT FROM 'Delivered' AND COALESCE(NEW.delivery_proof_url,'')='' THEN
    RAISE EXCEPTION 'Delivery proof photo is required' USING ERRCODE='22023';
  END IF;
  RETURN NEW;
END $$;

-- Customer payment with type, method, reference
DROP FUNCTION public.submit_customer_payment(uuid, integer, text, text);
CREATE FUNCTION public.submit_customer_payment(p_order_id uuid, p_amount integer, p_file_path text, p_file_name text, p_method text DEFAULT NULL, p_reference text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_order public.orders%ROWTYPE; v_type text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to submit payment' USING ERRCODE='42501'; END IF;
 IF p_amount IS NULL OR p_amount <= 0 OR p_file_path IS NULL OR p_file_name IS NULL OR btrim(p_file_name) = '' THEN RAISE EXCEPTION 'A positive payment amount and screenshot are required' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR v_order.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Order not found' USING ERRCODE='42501'; END IF;
 IF v_order.payment_status = 'submitted' AND v_order.payment_verification = 'pending' THEN RAISE EXCEPTION 'Your previous payment is awaiting verification' USING ERRCODE='22023'; END IF;
 IF v_order.status IN ('Delivered','Cancelled') THEN RAISE EXCEPTION 'This order is closed' USING ERRCODE='22023'; END IF;
 IF p_file_path NOT LIKE auth.uid()::text || '/' || p_order_id::text || '/%' THEN RAISE EXCEPTION 'Invalid payment attachment' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id='payment-proofs' AND name=p_file_path) THEN RAISE EXCEPTION 'Payment screenshot was not uploaded' USING ERRCODE='22023'; END IF;
 v_type := CASE
   WHEN v_order.expense_status='verified' THEN 'remaining'
   WHEN v_order.advance_required_pkr IS NOT NULL AND COALESCE(v_order.paid_amount_pkr,0) < v_order.advance_required_pkr THEN 'advance'
   WHEN v_order.advance_required_pkr IS NOT NULL THEN 'additional'
   ELSE 'payment' END;
 INSERT INTO public.order_payment_proofs(order_id,uploaded_by,file_url,file_name,submitted_amount_pkr,payment_type,payment_method,transaction_reference)
 VALUES(p_order_id,auth.uid(),p_file_path,p_file_name,p_amount,v_type,NULLIF(btrim(COALESCE(p_method,'')),''),NULLIF(btrim(COALESCE(p_reference,'')),''));
 UPDATE public.orders SET customer_submitted_amount_pkr=p_amount,payment_proof_url=p_file_path,payment_proof_name=p_file_name,payment_status='submitted',payment_submitted_at=clock_timestamp() WHERE id=p_order_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_customer_payment(uuid,integer,text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_customer_payment(uuid,integer,text,text,text,text) TO authenticated, service_role;

UPDATE public.orders SET payment_stage = public.derive_payment_stage(orders.*) WHERE payment_stage IS NULL;
