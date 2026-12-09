CREATE OR REPLACE FUNCTION public.pricing_item_line_total(p_item_data jsonb)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
AS $function$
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
  v_clean := (regexp_match(v_clean, '^[0-9]+(?:\.[0-9]+)?'))[1];
  IF COALESCE(v_clean, '') <> '' THEN v_price := v_clean::numeric; END IF;
  v_clean := regexp_replace(COALESCE(v_quantity_text, ''), '[^0-9]', '', 'g');
  IF COALESCE(v_clean, '') <> '' THEN v_quantity := v_clean::integer; END IF;
  IF v_quantity <= 0 THEN v_quantity := 1; END IF;
  IF v_price <= 0 THEN v_price := 0; END IF;
  RETURN v_price * v_quantity;
END;
$function$;