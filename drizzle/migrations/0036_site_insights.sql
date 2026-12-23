CREATE TABLE public.site_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  visit_id uuid NOT NULL,
  event_type text NOT NULL,
  path text NOT NULL,
  platform text NOT NULL DEFAULT 'web',
  device text NOT NULL DEFAULT 'unknown',
  source text NOT NULL DEFAULT 'direct',
  is_ad boolean NOT NULL DEFAULT false,
  campaign text,
  content text,
  placement text,
  referrer_host text,
  country text,
  value_ms integer,
  detail text
);
CREATE INDEX site_events_created_at_idx ON public.site_events (created_at);
CREATE INDEX site_events_visit_id_idx ON public.site_events (visit_id);

GRANT SELECT ON public.site_events TO authenticated;
GRANT ALL ON public.site_events TO service_role;
ALTER TABLE public.site_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read site events" ON public.site_events
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- The only write path: anonymous, validated, and unable to return data.
CREATE FUNCTION public.record_site_event(
  p_visit_id uuid, p_event_type text, p_path text,
  p_platform text DEFAULT 'web', p_device text DEFAULT 'unknown',
  p_source text DEFAULT 'direct', p_is_ad boolean DEFAULT false,
  p_campaign text DEFAULT NULL, p_content text DEFAULT NULL, p_placement text DEFAULT NULL,
  p_referrer_host text DEFAULT NULL, p_country text DEFAULT NULL,
  p_value_ms integer DEFAULT NULL, p_detail text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  label constant text := '^[[:alnum:] _.,+()|-]{1,80}$';
BEGIN
  IF p_visit_id IS NULL
     OR p_event_type IS NULL OR p_event_type NOT IN ('page_view','page_speed','error','signup','order_placed','whatsapp_click','app_open','app_install')
     OR p_path IS NULL OR p_path !~ '^/[a-z0-9/_:-]{0,80}$'
     OR p_platform IS NULL OR p_platform NOT IN ('web','android','ios')
     OR p_device IS NULL OR p_device NOT IN ('mobile','tablet','desktop','unknown') THEN
    RAISE EXCEPTION 'Invalid site event' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.site_events (visit_id, event_type, path, platform, device, source, is_ad,
    campaign, content, placement, referrer_host, country, value_ms, detail)
  VALUES (
    p_visit_id, p_event_type, p_path, p_platform, p_device,
    CASE WHEN p_source ~ label THEN lower(p_source) ELSE 'other' END,
    COALESCE(p_is_ad, false),
    CASE WHEN p_campaign ~ label THEN p_campaign END,
    CASE WHEN p_content ~ label THEN p_content END,
    CASE WHEN p_placement ~ label THEN p_placement END,
    CASE WHEN p_referrer_host ~ '^[a-z0-9.-]{1,80}$' THEN p_referrer_host END,
    CASE WHEN p_country ~ '^[A-Z]{2}$' THEN p_country END,
    CASE WHEN p_event_type = 'page_speed' AND p_value_ms BETWEEN 0 AND 120000 THEN p_value_ms END,
    CASE WHEN p_event_type = 'error' THEN left(regexp_replace(COALESCE(p_detail, 'Unknown error'), '[[:cntrl:]]', ' ', 'g'), 300) END
  );
END $$;
REVOKE ALL ON FUNCTION public.record_site_event(uuid, text, text, text, text, text, boolean, text, text, text, text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_site_event(uuid, text, text, text, text, text, boolean, text, text, text, text, text, integer, text) TO anon, authenticated, service_role;

-- Admin-only summary for the Insights tab; days are Pakistan time.
CREATE FUNCTION public.get_site_insights(p_from timestamptz, p_to timestamptz)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can view insights' USING ERRCODE = '42501';
  END IF;
  IF p_from IS NULL OR p_to IS NULL OR p_to <= p_from OR p_to - p_from > interval '367 days' THEN
    RAISE EXCEPTION 'Invalid insights period' USING ERRCODE = '22023';
  END IF;

  WITH e AS (
    SELECT * FROM public.site_events WHERE created_at >= p_from AND created_at < p_to
  ), v AS (
    SELECT visit_id,
      min(created_at) AS started,
      (array_agg(platform ORDER BY id))[1] AS platform,
      (array_agg(device ORDER BY id))[1] AS device,
      (array_agg(source ORDER BY id))[1] AS source,
      bool_or(is_ad) AS is_ad,
      (array_agg(campaign ORDER BY id) FILTER (WHERE campaign IS NOT NULL))[1] AS campaign,
      (array_agg(content ORDER BY id) FILTER (WHERE content IS NOT NULL))[1] AS content,
      (array_agg(placement ORDER BY id) FILTER (WHERE placement IS NOT NULL))[1] AS placement,
      (array_agg(country ORDER BY id) FILTER (WHERE country IS NOT NULL))[1] AS country,
      (array_agg(path ORDER BY id) FILTER (WHERE event_type = 'page_view'))[1] AS landing,
      count(*) FILTER (WHERE event_type = 'page_view') AS views,
      bool_or(event_type = 'signup') AS signed_up,
      bool_or(event_type = 'order_placed') AS ordered,
      bool_or(event_type = 'whatsapp_click') AS whatsapp,
      bool_or(event_type = 'page_view' AND path = '/signup') AS saw_signup,
      bool_or(event_type = 'page_view' AND path = '/place-order') AS saw_order
    FROM e GROUP BY visit_id
  ), w AS (
    SELECT *, (views = 1 AND NOT signed_up AND NOT ordered AND NOT whatsapp) AS bounced
    FROM v WHERE platform = 'web' AND views > 0
  ), speed AS (
    SELECT path, value_ms FROM e WHERE event_type = 'page_speed' AND platform = 'web' AND value_ms IS NOT NULL
  )
  SELECT jsonb_build_object(
    'totals', (SELECT jsonb_build_object(
      'visits', count(*), 'ad_visits', count(*) FILTER (WHERE is_ad),
      'page_views', COALESCE(sum(views), 0), 'bounces', count(*) FILTER (WHERE bounced),
      'signups', count(*) FILTER (WHERE signed_up), 'orders', count(*) FILTER (WHERE ordered),
      'whatsapp_clicks', count(*) FILTER (WHERE whatsapp)) FROM w),
    'records', jsonb_build_object(
      'accounts_created', (SELECT count(*) FROM public.profiles WHERE created_at >= p_from AND created_at < p_to),
      'orders_saved', (SELECT count(*) FROM public.orders WHERE created_at >= p_from AND created_at < p_to)),
    'funnel', (SELECT jsonb_build_object(
      'visits', count(*), 'saw_signup', count(*) FILTER (WHERE saw_signup),
      'signups', count(*) FILTER (WHERE signed_up), 'saw_order', count(*) FILTER (WHERE saw_order),
      'orders', count(*) FILTER (WHERE ordered)) FROM w),
    'ad_funnel', (SELECT jsonb_build_object(
      'visits', count(*), 'saw_signup', count(*) FILTER (WHERE saw_signup),
      'signups', count(*) FILTER (WHERE signed_up), 'saw_order', count(*) FILTER (WHERE saw_order),
      'orders', count(*) FILTER (WHERE ordered)) FROM w WHERE is_ad),
    'daily', COALESCE((SELECT jsonb_agg(d ORDER BY d->>'day') FROM (
      SELECT jsonb_build_object('day', to_char(started AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD'),
        'visits', count(*) FILTER (WHERE platform = 'web' AND views > 0),
        'ad_visits', count(*) FILTER (WHERE platform = 'web' AND views > 0 AND is_ad),
        'app_opens', count(*) FILTER (WHERE platform <> 'web')) AS d
      FROM v GROUP BY to_char(started AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD')) x), '[]'::jsonb),
    'sources', COALESCE((SELECT jsonb_agg(s ORDER BY (s->>'visits')::int DESC) FROM (
      SELECT jsonb_build_object('source', source, 'visits', count(*), 'ad_visits', count(*) FILTER (WHERE is_ad),
        'bounces', count(*) FILTER (WHERE bounced), 'signups', count(*) FILTER (WHERE signed_up),
        'orders', count(*) FILTER (WHERE ordered)) AS s
      FROM w GROUP BY source) x), '[]'::jsonb),
    'campaigns', COALESCE((SELECT jsonb_agg(c ORDER BY (c->>'visits')::int DESC) FROM (
      SELECT jsonb_build_object('source', source, 'campaign', campaign, 'content', content, 'placement', placement,
        'visits', count(*), 'bounces', count(*) FILTER (WHERE bounced),
        'saw_signup', count(*) FILTER (WHERE saw_signup), 'signups', count(*) FILTER (WHERE signed_up),
        'orders', count(*) FILTER (WHERE ordered)) AS c
      FROM w WHERE is_ad OR campaign IS NOT NULL
      GROUP BY source, campaign, content, placement) x), '[]'::jsonb),
    'pages', COALESCE((SELECT jsonb_agg(p ORDER BY (p->>'views')::int DESC) FROM (
      SELECT jsonb_build_object('path', pv.path, 'views', pv.views, 'visits', pv.visits,
        'landings', COALESCE(l.landings, 0), 'landing_bounces', COALESCE(l.bounces, 0),
        'load_ms', sp.p75, 'errors', COALESCE(er.errors, 0)) AS p
      FROM (SELECT path, count(*) AS views, count(DISTINCT visit_id) AS visits
            FROM e WHERE event_type = 'page_view' AND platform = 'web' GROUP BY path) pv
      LEFT JOIN (SELECT landing, count(*) AS landings, count(*) FILTER (WHERE bounced) AS bounces FROM w GROUP BY landing) l ON l.landing = pv.path
      LEFT JOIN (SELECT path, round(percentile_cont(0.75) WITHIN GROUP (ORDER BY value_ms))::int AS p75 FROM speed GROUP BY path) sp ON sp.path = pv.path
      LEFT JOIN (SELECT path, count(*) AS errors FROM e WHERE event_type = 'error' GROUP BY path) er ON er.path = pv.path) x), '[]'::jsonb),
    'speed', (SELECT jsonb_build_object('measured', count(*),
      'p75_ms', round(percentile_cont(0.75) WITHIN GROUP (ORDER BY value_ms))::int,
      'fast', count(*) FILTER (WHERE value_ms <= 2500),
      'slow', count(*) FILTER (WHERE value_ms > 4000)) FROM speed),
    'devices', COALESCE((SELECT jsonb_agg(jsonb_build_object('device', device, 'visits', n) ORDER BY n DESC)
      FROM (SELECT device, count(*) AS n FROM w GROUP BY device) x), '[]'::jsonb),
    'countries', COALESCE((SELECT jsonb_agg(jsonb_build_object('country', country, 'visits', n) ORDER BY n DESC)
      FROM (SELECT COALESCE(country, 'Unknown') AS country, count(*) AS n FROM w GROUP BY 1 ORDER BY n DESC LIMIT 20) x), '[]'::jsonb),
    'app', COALESCE((SELECT jsonb_agg(jsonb_build_object('platform', platform, 'installs', installs, 'opens', opens) ORDER BY platform)
      FROM (SELECT platform, count(*) FILTER (WHERE event_type = 'app_install') AS installs,
              count(DISTINCT visit_id) AS opens
            FROM e WHERE platform <> 'web' GROUP BY platform) x), '[]'::jsonb),
    'errors', COALESCE((SELECT jsonb_agg(jsonb_build_object('message', detail, 'path', path, 'platform', platform,
        'count', n, 'visits', visits, 'last_seen', last_seen) ORDER BY n DESC)
      FROM (SELECT detail, path, platform, count(*) AS n, count(DISTINCT visit_id) AS visits, max(created_at) AS last_seen
            FROM e WHERE event_type = 'error' GROUP BY detail, path, platform ORDER BY n DESC LIMIT 50) x), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.get_site_insights(timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_site_insights(timestamptz, timestamptz) TO authenticated, service_role;