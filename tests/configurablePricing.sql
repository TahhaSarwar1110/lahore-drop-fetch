BEGIN;
CREATE TEMP TABLE pricing_test_original_orders ON COMMIT DROP AS
SELECT id, additional_charges, order_total_pkr, charges_description FROM public.orders;

DO $$
DECLARE
  m uuid;
  c uuid;
  o uuid;
  city text;
  p jsonb;
  n integer;
  r public.pricing_mechanisms%ROWTYPE;
BEGIN
  SELECT user_id INTO m FROM public.user_roles WHERE role='manager' LIMIT 1;
  SELECT user_id INTO c FROM public.user_roles WHERE role='customer' LIMIT 1;
  SELECT name INTO city FROM public.operating_cities WHERE is_active ORDER BY name LIMIT 1;
  IF m IS NULL OR c IS NULL OR city IS NULL THEN RAISE EXCEPTION 'Pricing test prerequisites are missing'; END IF;

  IF public.pricing_item_line_total('{"Restaurant/Shop Name":"Test Restaurant","Item Name":"Food","Quantity":"1","Price (PKR)":"12000"}'::jsonb) <> 12000 THEN
    RAISE EXCEPTION 'Whole-number food price must contribute Rs. 12000 to the shopping bill';
  END IF;
  IF public.pricing_item_line_total('{"Quantity":"2","Expected Price (PKR)":"1750"}'::jsonb) <> 3500 THEN
    RAISE EXCEPTION 'Two items at Rs. 1750 must produce a Rs. 3500 shopping bill';
  END IF;
  IF public.pricing_item_line_total('{"Quantity":"2","Expected Price (PKR)":"PKR 1,250.50"}'::jsonb) <> 2501 THEN
    RAISE EXCEPTION 'Formatted decimal prices must retain their full numeric value';
  END IF;

  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
  PERFORM public.switch_pricing_mechanism('ITEM_BASED');
  SELECT public.calculate_order_pricing(1,1000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>500 THEN RAISE EXCEPTION '1 item must cost 500'; END IF;
  SELECT public.calculate_order_pricing(2,3000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>1500 THEN RAISE EXCEPTION '2 items must cost 1500'; END IF;
  SELECT public.calculate_order_pricing(3,3000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>1500 THEN RAISE EXCEPTION '3 items must cost 1500'; END IF;
  SELECT public.calculate_order_pricing(4,7000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>3000 THEN RAISE EXCEPTION '4 items must cost 3000'; END IF;

  PERFORM public.switch_pricing_mechanism('ORDER_VALUE_BASED');
  SELECT public.calculate_order_pricing(1,3000) INTO p;
  IF (p->>'allowed')::boolean OR (p->>'minimum_order_pkr')::integer<>3500 THEN RAISE EXCEPTION '3000 must not be allowed'; END IF;
  SELECT public.calculate_order_pricing(1,3500) INTO p;
  IF (p->>'service_charge_pkr')::integer<>500 THEN RAISE EXCEPTION '3500 must cost 500'; END IF;
  SELECT public.calculate_order_pricing(1,5000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>500 THEN RAISE EXCEPTION '5000 must cost 500'; END IF;
  SELECT public.calculate_order_pricing(1,5500) INTO p;
  IF (p->>'service_charge_pkr')::integer<>800 THEN RAISE EXCEPTION '5500 must cost 800'; END IF;
  SELECT public.calculate_order_pricing(1,10000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>800 THEN RAISE EXCEPTION '10000 must cost 800'; END IF;
  SELECT public.calculate_order_pricing(1,10500) INTO p;
  IF (p->>'service_charge_pkr')::integer<>1500 THEN RAISE EXCEPTION '10500 must cost 1500'; END IF;
  SELECT public.calculate_order_pricing(1,20000) INTO p;
  IF (p->>'service_charge_pkr')::integer<>1500 THEN RAISE EXCEPTION '20000 must cost 1500'; END IF;
  SELECT public.calculate_order_pricing(1,20500) INTO p;
  IF (p->>'service_charge_pkr')::integer<>2500 THEN RAISE EXCEPTION '20500 must cost 2500'; END IF;

  SELECT count(*) INTO n FROM public.pricing_mechanisms WHERE is_active;
  IF n<>1 THEN RAISE EXCEPTION 'Exactly one mechanism must be active'; END IF;
  PERFORM public.switch_pricing_mechanism('ORDER_VALUE_BASED');
  SELECT count(*) INTO n FROM public.pricing_mechanisms WHERE is_active;
  IF n<>1 THEN RAISE EXCEPTION 'Repeated activation must leave exactly one active mechanism'; END IF;

  BEGIN
    PERFORM public.update_pricing_mechanism('ORDER_VALUE_BASED','Invalid gap','{"minimum_order_pkr":3500,"tiers":[{"min_pkr":3500,"max_pkr":5000,"price_pkr":500},{"min_pkr":5002,"max_pkr":10000,"price_pkr":800},{"min_pkr":10001,"max_pkr":20000,"price_pkr":1500},{"min_pkr":20001,"max_pkr":null,"price_pkr":2500}]}'::jsonb);
    RAISE EXCEPTION 'Gapped pricing unexpectedly accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;

  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
  BEGIN
    PERFORM public.switch_pricing_mechanism('ITEM_BASED');
    RAISE EXCEPTION 'Customer unexpectedly switched pricing';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.place_order_with_pricing('Pricing rollback test address','within_city',city,null,null,'[{"item_type":"groceries","item_data":{"Item Name":"Below minimum","Quantity":"1","Expected Price (PKR)":"3000"}}]'::jsonb);
    RAISE EXCEPTION 'Below-minimum order unexpectedly placed';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  SELECT count(*) INTO n FROM public.orders WHERE delivery_address LIKE '%Pricing rollback test address%';
  IF n<>0 THEN RAISE EXCEPTION 'Rejected order left partial records'; END IF;

  SELECT id INTO o FROM public.place_order_with_pricing('Pricing engine test address','within_city',city,null,null,'[{"item_type":"groceries","item_data":{"Item Name":"Boundary order","Quantity":"2","Expected Price (PKR)":"1750"},"image_url":null}]'::jsonb);
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id=o AND pricing_shopping_bill_pkr=3500 AND pricing_service_charge_pkr=500 AND pricing_initial_payable_pkr=4000 AND order_total_pkr=4000 AND additional_charges=500 AND pricing_mechanism_type='ORDER_VALUE_BASED') THEN
    RAISE EXCEPTION 'Order pricing snapshot is incorrect';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.order_items WHERE order_id=o) THEN RAISE EXCEPTION 'Atomic item insertion failed'; END IF;
  BEGIN
    UPDATE public.orders SET pricing_service_charge_pkr=999 WHERE id=o;
    RAISE EXCEPTION 'Pricing snapshot unexpectedly mutable';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.orders SET additional_charges=1 WHERE id=o;
    RAISE EXCEPTION 'Customer unexpectedly changed service charge';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  IF EXISTS (
    SELECT 1 FROM pricing_test_original_orders old JOIN public.orders current ON current.id=old.id
    WHERE current.additional_charges IS DISTINCT FROM old.additional_charges
      OR current.order_total_pkr IS DISTINCT FROM old.order_total_pkr
      OR current.charges_description IS DISTINCT FROM old.charges_description
  ) THEN RAISE EXCEPTION 'Historical order pricing changed'; END IF;

  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
  SELECT * INTO r FROM public.switch_pricing_mechanism('ITEM_BASED');
  IF r.mechanism_type<>'ITEM_BASED' OR NOT r.is_active THEN RAISE EXCEPTION 'Item pricing restoration failed'; END IF;
END $$;
ROLLBACK;
