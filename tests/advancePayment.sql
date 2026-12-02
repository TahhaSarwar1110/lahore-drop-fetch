-- Run in a transaction and roll back: checks server tier calculation and validation.
BEGIN;
SELECT a, public.advance_for_amount((SELECT tiers FROM public.advance_payment_settings), a)->>'required_pkr' AS required
FROM unnest(ARRAY[5000,10000,15000,20000,25000,50000,60000]) a; -- expect 1500,3000,6000,8000,12500,25000,36000
DO $$ BEGIN PERFORM public.validate_advance_tiers('[{"min":0,"max":100,"percent":30},{"min":200,"max":null,"percent":40}]'); RAISE EXCEPTION 'gap accepted'; EXCEPTION WHEN sqlstate '22023' THEN NULL; END $$;
ROLLBACK;
