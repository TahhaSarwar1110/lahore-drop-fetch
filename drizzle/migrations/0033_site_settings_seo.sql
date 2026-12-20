CREATE TABLE public.site_settings (
  key text PRIMARY KEY CHECK (key ~ '^[a-z_]{2,40}$'),
  value jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(value) = 'object' AND pg_column_size(value) <= 65536),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_settings_public_read ON public.site_settings FOR SELECT TO anon USING (key = 'seo');
CREATE POLICY site_settings_signed_in_read ON public.site_settings FOR SELECT TO authenticated USING (key = 'seo' OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY site_settings_admin_insert ON public.site_settings FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY site_settings_admin_update ON public.site_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY seo_images_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'seo-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY seo_images_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'seo-images' AND (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'seo-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY seo_images_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'seo-images' AND (select public.has_role((select auth.uid()), 'admin')));