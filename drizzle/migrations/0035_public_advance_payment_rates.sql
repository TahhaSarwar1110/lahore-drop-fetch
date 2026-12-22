CREATE OR REPLACE FUNCTION public.get_public_advance_payment_settings()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object('enabled', s.enabled, 'tiers', s.tiers)
  FROM public.advance_payment_settings s WHERE s.id = true
$$;
REVOKE ALL ON FUNCTION public.get_public_advance_payment_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_advance_payment_settings() TO anon, authenticated, service_role;