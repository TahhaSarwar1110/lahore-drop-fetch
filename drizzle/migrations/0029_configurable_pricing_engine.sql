CREATE TABLE public.pricing_mechanisms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mechanism_type text NOT NULL UNIQUE CHECK (mechanism_type IN ('ITEM_BASED', 'ORDER_VALUE_BASED')),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
  is_active boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.pricing_mechanisms TO anon, authenticated;
GRANT ALL ON public.pricing_mechanisms TO service_role;
ALTER TABLE public.pricing_mechanisms ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX pricing_mechanisms_one_active ON public.pricing_mechanisms (is_active) WHERE is_active;
CREATE POLICY pricing_mechanisms_public_active_read ON public.pricing_mechanisms
  FOR SELECT TO anon USING (is_active);
CREATE POLICY pricing_mechanisms_authenticated_read ON public.pricing_mechanisms
  FOR SELECT TO authenticated USING (
    is_active
    OR (select public.has_role((select auth.uid()), 'admin'))
    OR (select public.has_role((select auth.uid()), 'manager'))
  );

INSERT INTO public.pricing_mechanisms (mechanism_type, name, is_active, config) VALUES
(
  'ITEM_BASED',
  'Item-Based Pricing',
  true,
  '{"tiers":[{"min_items":1,"max_items":1,"price_pkr":500,"label":"1 item"},{"min_items":2,"max_items":3,"price_pkr":1500,"label":"2–3 items"},{"min_items":4,"max_items":null,"price_pkr":3000,"label":"4+ items"}]}'::jsonb
),
(
  'ORDER_VALUE_BASED',
  'Order-Value-Based Pricing',
  false,
  '{"minimum_order_pkr":3500,"tiers":[{"min_pkr":3500,"max_pkr":5000,"price_pkr":500,"label":"Rs. 3,500 – Rs. 5,000"},{"min_pkr":5001,"max_pkr":10000,"price_pkr":800,"label":"Rs. 5,001 – Rs. 10,000"},{"min_pkr":10001,"max_pkr":20000,"price_pkr":1500,"label":"Rs. 10,001 – Rs. 20,000"},{"min_pkr":20001,"max_pkr":null,"price_pkr":2500,"label":"Above Rs. 20,000"}]}'::jsonb
);

CREATE TRIGGER update_pricing_mechanisms_timestamp
BEFORE UPDATE ON public.pricing_mechanisms
FOR EACH ROW EXECUTE FUNCTION public.update_pricing_bundle_timestamp();

ALTER TABLE public.orders
  ADD COLUMN pricing_mechanism_type text,
  ADD COLUMN pricing_mechanism_name text,
  ADD COLUMN pricing_tier_label text,
  ADD COLUMN pricing_shopping_bill_pkr integer,
  ADD COLUMN pricing_service_charge_pkr integer,
  ADD COLUMN pricing_initial_payable_pkr integer;

COMMENT ON COLUMN public.orders.pricing_mechanism_type IS 'Pricing mechanism snapshot at order placement; null for legacy orders.';
COMMENT ON COLUMN public.orders.pricing_tier_label IS 'Applied pricing tier snapshot at order placement.';
COMMENT ON COLUMN public.orders.pricing_shopping_bill_pkr IS 'Customer-estimated shopping bill used by the pricing engine at placement.';
COMMENT ON COLUMN public.orders.pricing_service_charge_pkr IS 'Initial service/delivery charge snapshot; additional_charges remains the operational charge.';
COMMENT ON COLUMN public.orders.pricing_initial_payable_pkr IS 'Initial shopping bill plus pricing service charge, before separately assessed third-party delivery.';

CREATE FUNCTION public.validate_pricing_configuration(p_mechanism_type text, p_config jsonb)
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier jsonb;
  v_index integer := 0;
  v_count integer;
  v_minimum integer;
  v_maximum integer;
  v_previous_maximum integer;
  v_price numeric;
BEGIN
  IF p_mechanism_type NOT IN ('ITEM_BASED', 'ORDER_VALUE_BASED') THEN
    RAISE EXCEPTION 'Invalid pricing mechanism' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_config) IS DISTINCT FROM 'object' OR jsonb_typeof(p_config->'tiers') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Pricing configuration must contain tiers' USING ERRCODE = '22023';
  END IF;
  v_count := jsonb_array_length(p_config->'tiers');
  IF (p_mechanism_type = 'ITEM_BASED' AND v_count <> 3) OR (p_mechanism_type = 'ORDER_VALUE_BASED' AND v_count <> 4) THEN
    RAISE EXCEPTION 'The pricing mechanism has an invalid number of tiers' USING ERRCODE = '22023';
  END IF;
  IF p_mechanism_type = 'ORDER_VALUE_BASED' THEN
    IF jsonb_typeof(p_config->'minimum_order_pkr') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Minimum order value is required' USING ERRCODE = '22023';
    END IF;
    v_minimum := (p_config->>'minimum_order_pkr')::integer;
    IF v_minimum <= 0 OR v_minimum::numeric <> (p_config->>'minimum_order_pkr')::numeric THEN
      RAISE EXCEPTION 'Minimum order value must be a positive whole PKR amount' USING ERRCODE = '22023';
    END IF;
  END IF;

  FOR v_tier IN SELECT value FROM jsonb_array_elements(p_config->'tiers') LOOP
    v_index := v_index + 1;
    IF jsonb_typeof(v_tier) IS DISTINCT FROM 'object' OR jsonb_typeof(v_tier->'price_pkr') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Each tier requires a numeric charge' USING ERRCODE = '22023';
    END IF;
    v_price := (v_tier->>'price_pkr')::numeric;
    IF v_price <= 0 OR v_price <> trunc(v_price) THEN
      RAISE EXCEPTION 'Tier charges must be positive whole PKR amounts' USING ERRCODE = '22023';
    END IF;

    IF p_mechanism_type = 'ITEM_BASED' THEN
      IF jsonb_typeof(v_tier->'min_items') IS DISTINCT FROM 'number' THEN
        RAISE EXCEPTION 'Each item tier requires a minimum item count' USING ERRCODE = '22023';
      END IF;
      v_minimum := (v_tier->>'min_items')::integer;
      IF v_minimum <= 0 OR v_minimum::numeric <> (v_tier->>'min_items')::numeric THEN
        RAISE EXCEPTION 'Item counts must be positive whole numbers' USING ERRCODE = '22023';
      END IF;
      IF (v_index = 1 AND v_minimum <> 1) OR (v_index > 1 AND v_minimum <> v_previous_maximum + 1) THEN
        RAISE EXCEPTION 'Item tiers must be contiguous and start at 1' USING ERRCODE = '22023';
      END IF;
      IF v_index = v_count THEN
        IF jsonb_typeof(v_tier->'max_items') IS DISTINCT FROM 'null' THEN
          RAISE EXCEPTION 'The final item tier must be open-ended' USING ERRCODE = '22023';
        END IF;
      ELSE
        IF jsonb_typeof(v_tier->'max_items') IS DISTINCT FROM 'number' THEN
          RAISE EXCEPTION 'Only the final item tier can be open-ended' USING ERRCODE = '22023';
        END IF;
        v_maximum := (v_tier->>'max_items')::integer;
        IF v_maximum < v_minimum OR v_maximum::numeric <> (v_tier->>'max_items')::numeric THEN
          RAISE EXCEPTION 'Invalid item tier range' USING ERRCODE = '22023';
        END IF;
        v_previous_maximum := v_maximum;
      END IF;
    ELSE
      IF jsonb_typeof(v_tier->'min_pkr') IS DISTINCT FROM 'number' THEN
        RAISE EXCEPTION 'Each value tier requires a minimum amount' USING ERRCODE = '22023';
      END IF;
      v_minimum := (v_tier->>'min_pkr')::integer;
      IF v_minimum <= 0 OR v_minimum::numeric <> (v_tier->>'min_pkr')::numeric THEN
        RAISE EXCEPTION 'Tier amounts must be positive whole PKR values' USING ERRCODE = '22023';
      END IF;
      IF (v_index = 1 AND v_minimum <> (p_config->>'minimum_order_pkr')::integer)
         OR (v_index > 1 AND v_minimum <> v_previous_maximum + 1) THEN
        RAISE EXCEPTION 'Value tiers must be contiguous and start at the minimum order value' USING ERRCODE = '22023';
      END IF;
      IF v_index = v_count THEN
        IF jsonb_typeof(v_tier->'max_pkr') IS DISTINCT FROM 'null' THEN
          RAISE EXCEPTION 'The final value tier must be open-ended' USING ERRCODE = '22023';
        END IF;
      ELSE
        IF jsonb_typeof(v_tier->'max_pkr') IS DISTINCT FROM 'number' THEN
          RAISE EXCEPTION 'Only the final value tier can be open-ended' USING ERRCODE = '22023';
        END IF;
        v_maximum := (v_tier->>'max_pkr')::integer;
        IF v_maximum < v_minimum OR v_maximum::numeric <> (v_tier->>'max_pkr')::numeric THEN
          RAISE EXCEPTION 'Invalid order-value tier range' USING ERRCODE = '22023';
        END IF;
        v_previous_maximum := v_maximum;
      END IF;
    END IF;
  END LOOP;
END;
$$;

CREATE FUNCTION public.calculate_order_pricing(p_item_count integer, p_shopping_bill_pkr integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mechanism public.pricing_mechanisms%ROWTYPE;
  v_tier jsonb;
  v_charge integer;
  v_minimum integer;
  v_label text;
BEGIN
  IF p_item_count IS NULL OR p_item_count < 1 OR p_shopping_bill_pkr IS NULL OR p_shopping_bill_pkr < 0 THEN
    RAISE EXCEPTION 'At least one item and a non-negative shopping bill are required' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_mechanism FROM public.pricing_mechanisms WHERE is_active LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No active pricing mechanism is configured' USING ERRCODE = '22023'; END IF;

  IF v_mechanism.mechanism_type = 'ITEM_BASED' THEN
    SELECT tiers.tier INTO v_tier
    FROM jsonb_array_elements(v_mechanism.config->'tiers') AS tiers(tier)
    WHERE p_item_count >= (tiers.tier->>'min_items')::integer
      AND (jsonb_typeof(tiers.tier->'max_items') = 'null' OR p_item_count <= (tiers.tier->>'max_items')::integer)
    ORDER BY (tiers.tier->>'min_items')::integer
    LIMIT 1;
  ELSE
    v_minimum := (v_mechanism.config->>'minimum_order_pkr')::integer;
    IF p_shopping_bill_pkr < v_minimum THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'mechanism_type', v_mechanism.mechanism_type,
        'mechanism_name', v_mechanism.name,
        'shopping_bill_pkr', p_shopping_bill_pkr,
        'minimum_order_pkr', v_minimum,
        'applied_tier', NULL,
        'service_charge_pkr', NULL,
        'initial_payable_pkr', NULL,
        'message', format('Minimum shopping bill is Rs. %s under order-value-based pricing', to_char(v_minimum, 'FM999,999,999,990'))
      );
    END IF;
    SELECT tiers.tier INTO v_tier
    FROM jsonb_array_elements(v_mechanism.config->'tiers') AS tiers(tier)
    WHERE p_shopping_bill_pkr >= (tiers.tier->>'min_pkr')::integer
      AND (jsonb_typeof(tiers.tier->'max_pkr') = 'null' OR p_shopping_bill_pkr <= (tiers.tier->>'max_pkr')::integer)
    ORDER BY (tiers.tier->>'min_pkr')::integer
    LIMIT 1;
  END IF;

  IF v_tier IS NULL THEN RAISE EXCEPTION 'No pricing tier applies to this order' USING ERRCODE = '22023'; END IF;
  v_charge := (v_tier->>'price_pkr')::integer;
  v_label := NULLIF(v_tier->>'label', '');
  RETURN jsonb_build_object(
    'allowed', true,
    'mechanism_type', v_mechanism.mechanism_type,
    'mechanism_name', v_mechanism.name,
    'shopping_bill_pkr', p_shopping_bill_pkr,
    'minimum_order_pkr', CASE WHEN v_mechanism.mechanism_type = 'ORDER_VALUE_BASED' THEN (v_mechanism.config->>'minimum_order_pkr')::integer ELSE NULL END,
    'applied_tier', v_label,
    'service_charge_pkr', v_charge,
    'initial_payable_pkr', p_shopping_bill_pkr + v_charge,
    'message', NULL
  );
END;
$$;

CREATE FUNCTION public.pricing_item_line_total(p_item_data jsonb)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_price_text text;
  v_quantity_text text;
  v_price numeric := 0;
  v_quantity integer := 1;
  v_clean text;
BEGIN
  IF jsonb_typeof(p_item_data) IS DISTINCT FROM 'object' THEN RETURN 0; END IF;
  SELECT value INTO v_price_text FROM jsonb_each_text(p_item_data)
    WHERE lower(key) LIKE '%price%' ORDER BY key LIMIT 1;
  SELECT value INTO v_quantity_text FROM jsonb_each_text(p_item_data)
    WHERE lower(key) LIKE '%quantity%' OR lower(key) = 'qty' ORDER BY key LIMIT 1;
  v_clean := regexp_replace(COALESCE(v_price_text, ''), '[^0-9.]', '', 'g');
  v_clean := substring(v_clean FROM '^[0-9]+(\.[0-9]+)?');
  IF COALESCE(v_clean, '') <> '' THEN v_price := v_clean::numeric; END IF;
  v_clean := regexp_replace(COALESCE(v_quantity_text, ''), '[^0-9]', '', 'g');
  IF COALESCE(v_clean, '') <> '' THEN v_quantity := v_clean::integer; END IF;
  IF v_quantity <= 0 THEN v_quantity := 1; END IF;
  IF v_price <= 0 THEN v_price := 0; END IF;
  RETURN v_price * v_quantity;
END;
$$;

CREATE FUNCTION public.update_pricing_mechanism(p_mechanism_type text, p_name text, p_config jsonb)
RETURNS public.pricing_mechanisms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_mechanism public.pricing_mechanisms%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')) THEN
    RAISE EXCEPTION 'Admin or Manager access required' USING ERRCODE = '42501';
  END IF;
  IF char_length(btrim(COALESCE(p_name, ''))) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Pricing mechanism name must be between 2 and 100 characters' USING ERRCODE = '22023';
  END IF;
  PERFORM public.validate_pricing_configuration(p_mechanism_type, p_config);
  UPDATE public.pricing_mechanisms SET name = btrim(p_name), config = p_config
    WHERE mechanism_type = p_mechanism_type RETURNING * INTO v_mechanism;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pricing mechanism not found' USING ERRCODE = 'P0002'; END IF;
  RETURN v_mechanism;
END;
$$;

CREATE FUNCTION public.switch_pricing_mechanism(p_mechanism_type text)
RETURNS public.pricing_mechanisms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_mechanism public.pricing_mechanisms%ROWTYPE; v_active_count integer;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')) THEN
    RAISE EXCEPTION 'Admin or Manager access required' USING ERRCODE = '42501';
  END IF;
  IF p_mechanism_type NOT IN ('ITEM_BASED', 'ORDER_VALUE_BASED') THEN
    RAISE EXCEPTION 'Invalid pricing mechanism' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(761942);
  IF NOT EXISTS (SELECT 1 FROM public.pricing_mechanisms WHERE mechanism_type = p_mechanism_type) THEN
    RAISE EXCEPTION 'Pricing mechanism not found' USING ERRCODE = 'P0002';
  END IF;
  UPDATE public.pricing_mechanisms SET is_active = false WHERE is_active;
  UPDATE public.pricing_mechanisms SET is_active = true WHERE mechanism_type = p_mechanism_type;
  SELECT count(*) INTO v_active_count FROM public.pricing_mechanisms WHERE is_active;
  IF v_active_count <> 1 THEN RAISE EXCEPTION 'Exactly one pricing mechanism must remain active'; END IF;
  SELECT * INTO v_mechanism FROM public.pricing_mechanisms WHERE mechanism_type = p_mechanism_type;
  RETURN v_mechanism;
END;
$$;

CREATE FUNCTION public.place_order_with_pricing(
  p_delivery_address text,
  p_delivery_type text,
  p_delivery_from_city text,
  p_delivery_latitude numeric,
  p_delivery_longitude numeric,
  p_items jsonb
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_item jsonb;
  v_shopping numeric := 0;
  v_shopping_pkr integer;
  v_pricing jsonb;
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_user IS NULL OR NOT (public.has_role(v_user, 'customer') OR public.has_role(v_user, 'admin')) THEN
    RAISE EXCEPTION 'Customer access required' USING ERRCODE = '42501';
  END IF;
  IF char_length(btrim(COALESCE(p_delivery_address, ''))) < 10 THEN
    RAISE EXCEPTION 'Delivery address is required (min 10 characters)' USING ERRCODE = '22023';
  END IF;
  IF p_delivery_type NOT IN ('within_city', 'out_of_city', 'out_of_country') THEN
    RAISE EXCEPTION 'Invalid delivery type' USING ERRCODE = '22023';
  END IF;
  IF COALESCE(btrim(p_delivery_from_city), '') = '' OR NOT EXISTS (
    SELECT 1 FROM public.operating_cities WHERE name = p_delivery_from_city AND is_active
  ) THEN
    RAISE EXCEPTION 'Please select an available operating city' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Please add at least one item to your order' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF jsonb_typeof(v_item) IS DISTINCT FROM 'object' OR jsonb_typeof(v_item->'item_data') IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'Invalid order item' USING ERRCODE = '22023';
    END IF;
    IF COALESCE(btrim(v_item->>'item_type'), '') = '' THEN
      RAISE EXCEPTION 'Every item requires a category' USING ERRCODE = '22023';
    END IF;
    v_shopping := v_shopping + public.pricing_item_line_total(v_item->'item_data');
  END LOOP;
  v_shopping_pkr := round(v_shopping)::integer;
  v_pricing := public.calculate_order_pricing(jsonb_array_length(p_items), v_shopping_pkr);
  IF NOT COALESCE((v_pricing->>'allowed')::boolean, false) THEN
    RAISE EXCEPTION '%', COALESCE(v_pricing->>'message', 'This order is not eligible under the active pricing mechanism') USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.orders (
    user_id, delivery_address, delivery_type, delivery_from_city,
    delivery_latitude, delivery_longitude, status, additional_charges,
    order_total_pkr, charges_description, delivery_payment_status,
    pricing_mechanism_type, pricing_mechanism_name, pricing_tier_label,
    pricing_shopping_bill_pkr, pricing_service_charge_pkr, pricing_initial_payable_pkr
  ) VALUES (
    v_user,
    '[' || upper(replace(p_delivery_type, '_', ' ')) || '] ' || btrim(p_delivery_address),
    p_delivery_type, btrim(p_delivery_from_city), p_delivery_latitude, p_delivery_longitude,
    'Pending', (v_pricing->>'service_charge_pkr')::integer,
    (v_pricing->>'initial_payable_pkr')::integer,
    (v_pricing->>'mechanism_name') || ' · ' || (v_pricing->>'applied_tier'),
    CASE WHEN p_delivery_type = 'within_city' THEN 'not_required' ELSE 'pending' END,
    v_pricing->>'mechanism_type', v_pricing->>'mechanism_name', v_pricing->>'applied_tier',
    v_shopping_pkr, (v_pricing->>'service_charge_pkr')::integer, (v_pricing->>'initial_payable_pkr')::integer
  ) RETURNING * INTO v_order;

  INSERT INTO public.order_items (order_id, item_type, item_data, image_url, pickup_latitude, pickup_longitude)
  SELECT v_order.id, items.item->>'item_type', items.item->'item_data', NULLIF(items.item->>'image_url', ''),
    NULLIF(items.item->>'pickup_latitude', '')::numeric, NULLIF(items.item->>'pickup_longitude', '')::numeric
  FROM jsonb_array_elements(p_items) AS items(item);

  RETURN v_order;
END;
$$;

CREATE FUNCTION public.protect_order_pricing_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.pricing_mechanism_type IS DISTINCT FROM OLD.pricing_mechanism_type
    OR NEW.pricing_mechanism_name IS DISTINCT FROM OLD.pricing_mechanism_name
    OR NEW.pricing_tier_label IS DISTINCT FROM OLD.pricing_tier_label
    OR NEW.pricing_shopping_bill_pkr IS DISTINCT FROM OLD.pricing_shopping_bill_pkr
    OR NEW.pricing_service_charge_pkr IS DISTINCT FROM OLD.pricing_service_charge_pkr
    OR NEW.pricing_initial_payable_pkr IS DISTINCT FROM OLD.pricing_initial_payable_pkr THEN
    RAISE EXCEPTION 'Order pricing snapshots are immutable' USING ERRCODE = '42501';
  END IF;
  IF (NEW.additional_charges IS DISTINCT FROM OLD.additional_charges
      OR NEW.order_total_pkr IS DISTINCT FROM OLD.order_total_pkr
      OR NEW.charges_description IS DISTINCT FROM OLD.charges_description)
     AND auth.uid() IS NOT NULL
     AND NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')) THEN
    RAISE EXCEPTION 'Pricing can only be changed by authorized staff or server functions' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_order_pricing_snapshot
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.protect_order_pricing_snapshot();

DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
REVOKE INSERT ON public.orders FROM anon, authenticated;

REVOKE ALL ON FUNCTION public.validate_pricing_configuration(text, jsonb) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.pricing_item_line_total(jsonb) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.calculate_order_pricing(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.calculate_order_pricing(integer, integer) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.update_pricing_mechanism(text, text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.update_pricing_mechanism(text, text, jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.switch_pricing_mechanism(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.switch_pricing_mechanism(text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.place_order_with_pricing(text, text, text, numeric, numeric, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_order_with_pricing(text, text, text, numeric, numeric, jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.protect_order_pricing_snapshot() FROM public, anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.pricing_mechanisms;
