GRANT SELECT ON public.operating_cities TO anon;
CREATE POLICY operating_cities_public_active_read ON public.operating_cities
  FOR SELECT TO anon USING (is_active);

GRANT EXECUTE ON FUNCTION public.calculate_order_pricing(integer, integer) TO anon;

CREATE TABLE public.order_drafts (
  id uuid PRIMARY KEY,
  user_id uuid,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  item_count integer NOT NULL DEFAULT 0,
  shopping_bill_pkr integer NOT NULL DEFAULT 0,
  current_step smallint NOT NULL DEFAULT 1,
  furthest_step smallint NOT NULL DEFAULT 1,
  delivery_from_city text,
  delivery_type text,
  address_entered boolean NOT NULL DEFAULT false,
  events jsonb NOT NULL DEFAULT '[]'::jsonb,
  source text NOT NULL DEFAULT 'direct',
  is_ad boolean NOT NULL DEFAULT false,
  campaign text,
  device text NOT NULL DEFAULT 'unknown',
  platform text NOT NULL DEFAULT 'web',
  order_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_drafts_recent_idx ON public.order_drafts (updated_at DESC, id DESC);
CREATE INDEX order_drafts_user_idx ON public.order_drafts (user_id);
CREATE INDEX order_drafts_order_idx ON public.order_drafts (order_id);

GRANT SELECT ON public.order_drafts TO authenticated;
GRANT ALL ON public.order_drafts TO service_role;
ALTER TABLE public.order_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read order drafts" ON public.order_drafts
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.log_order_draft(
  p_draft_id uuid,
  p_items jsonb,
  p_shopping_bill_pkr integer,
  p_step integer,
  p_delivery_from_city text DEFAULT NULL,
  p_delivery_type text DEFAULT NULL,
  p_address_entered boolean DEFAULT false,
  p_events jsonb DEFAULT '[]'::jsonb,
  p_source text DEFAULT 'direct',
  p_is_ad boolean DEFAULT false,
  p_campaign text DEFAULT NULL,
  p_device text DEFAULT 'unknown',
  p_platform text DEFAULT 'web',
  p_order_id uuid DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  label constant text := '^[[:alnum:] _.,+()|-]{1,80}$';
  allowed constant text[] := ARRAY['opened','item_added','item_updated','item_removed','step_changed','step_blocked',
    'login_clicked','account_created','account_failed','submit_failed','order_placed'];
  v_user uuid := auth.uid();
  v_existing public.order_drafts%ROWTYPE;
  v_new_events jsonb;
  v_events jsonb;
  v_order uuid;
  v_step smallint;
BEGIN
  IF p_draft_id IS NULL
     OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) > 40 OR pg_column_size(p_items) > 40000
     OR jsonb_typeof(p_events) IS DISTINCT FROM 'array' OR jsonb_array_length(p_events) > 30 OR pg_column_size(p_events) > 8000
     OR p_step IS NULL OR p_step NOT BETWEEN 1 AND 3
     OR p_shopping_bill_pkr IS NULL OR p_shopping_bill_pkr < 0 THEN
    RAISE EXCEPTION 'Invalid order draft' USING ERRCODE = '22023';
  END IF;
  v_step := p_step::smallint;

  SELECT * INTO v_existing FROM public.order_drafts WHERE id = p_draft_id FOR UPDATE;
  -- A finished attempt is closed, and an attempt linked to an account only accepts that account.
  IF FOUND AND (v_existing.order_id IS NOT NULL OR (v_existing.user_id IS NOT NULL AND v_existing.user_id IS DISTINCT FROM v_user)) THEN
    RETURN;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'e', e.value->>'e',
      'd', NULLIF(left(COALESCE(e.value->>'d', ''), 200), ''),
      's', CASE WHEN (e.value->>'s') ~ '^[1-3]$' THEN (e.value->>'s')::integer ELSE v_step END,
      't', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')) ORDER BY e.ord), '[]'::jsonb)
    INTO v_new_events
  FROM jsonb_array_elements(p_events) WITH ORDINALITY AS e(value, ord)
  WHERE jsonb_typeof(e.value) = 'object' AND (e.value->>'e') = ANY (allowed);

  IF p_order_id IS NOT NULL AND v_user IS NOT NULL THEN
    SELECT id INTO v_order FROM public.orders WHERE id = p_order_id AND user_id = v_user;
  END IF;

  IF v_existing.id IS NULL THEN
    INSERT INTO public.order_drafts (id, user_id, items, item_count, shopping_bill_pkr, current_step, furthest_step,
      delivery_from_city, delivery_type, address_entered, events, source, is_ad, campaign, device, platform, order_id)
    VALUES (p_draft_id, v_user, p_items, jsonb_array_length(p_items), p_shopping_bill_pkr, v_step, v_step,
      NULLIF(left(btrim(COALESCE(p_delivery_from_city, '')), 80), ''),
      CASE WHEN p_delivery_type IN ('within_city','out_of_city','out_of_country') THEN p_delivery_type END,
      COALESCE(p_address_entered, false), v_new_events,
      CASE WHEN p_source ~ label THEN lower(p_source) ELSE 'other' END,
      COALESCE(p_is_ad, false),
      CASE WHEN p_campaign ~ label THEN p_campaign END,
      CASE WHEN p_device IN ('mobile','tablet','desktop') THEN p_device ELSE 'unknown' END,
      CASE WHEN p_platform IN ('web','android','ios') THEN p_platform ELSE 'web' END,
      v_order);
  ELSE
    SELECT COALESCE(jsonb_agg(x.value ORDER BY x.ord), '[]'::jsonb) INTO v_events
    FROM (
      SELECT value, ord FROM jsonb_array_elements(v_existing.events || v_new_events) WITH ORDINALITY AS a(value, ord)
      ORDER BY ord DESC LIMIT 150
    ) x;
    UPDATE public.order_drafts SET
      user_id = COALESCE(v_existing.user_id, v_user),
      items = p_items,
      item_count = jsonb_array_length(p_items),
      shopping_bill_pkr = p_shopping_bill_pkr,
      current_step = v_step,
      furthest_step = GREATEST(v_existing.furthest_step, v_step),
      delivery_from_city = NULLIF(left(btrim(COALESCE(p_delivery_from_city, '')), 80), ''),
      delivery_type = CASE WHEN p_delivery_type IN ('within_city','out_of_city','out_of_country') THEN p_delivery_type END,
      address_entered = COALESCE(p_address_entered, false),
      events = v_events,
      order_id = v_order,
      updated_at = now()
    WHERE id = p_draft_id;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.log_order_draft(uuid, jsonb, integer, integer, text, text, boolean, jsonb, text, boolean, text, text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_order_draft(uuid, jsonb, integer, integer, text, text, boolean, jsonb, text, boolean, text, text, text, uuid) TO anon, authenticated, service_role;