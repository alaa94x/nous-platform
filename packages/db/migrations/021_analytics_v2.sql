-- Nous analytics v2
--
--   * anonymous visitor id and language on every event
--   * where each brief came from (session, referrer, UTM, landing page)
--   * insights_report(): every number on the admin Insights page, computed in
--     Postgres in Qatar time (no 1000-row API cap, stays fast as data grows)
--   * lead_journey(): what a lead did on the site before sending a brief
--
-- Safe to run more than once. Apply in the Supabase SQL editor.

-- ── Columns ────────────────────────────────────────────────────────────────

ALTER TABLE public.analytics_events
  ADD COLUMN IF NOT EXISTS visitor_id TEXT,
  ADD COLUMN IF NOT EXISTS lang TEXT;

ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS visitor_id TEXT,
  ADD COLUMN IF NOT EXISTS referrer TEXT,
  ADD COLUMN IF NOT EXISTS landing_path TEXT,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT;

CREATE INDEX IF NOT EXISTS analytics_events_event_created_idx
  ON public.analytics_events (event, created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_visitor_idx
  ON public.analytics_events (visitor_id);

-- ── insights_report ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.insights_report(p_since TIMESTAMPTZ, p_until TIMESTAMPTZ)
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = public
AS $$
WITH ev AS (
  SELECT
    e.*,
    COALESCE(e.session_id, e.id::text) AS sid,
    COALESCE(e.visitor_id, e.session_id, e.id::text) AS vid,
    NULLIF(rtrim(e.path, '/'), '') AS p
  FROM analytics_events e
  WHERE e.created_at >= p_since AND e.created_at < p_until
),
sess AS (
  SELECT
    sid,
    min(vid) AS vid,
    (array_agg(referrer ORDER BY created_at) FILTER (WHERE event = 'page_view'))[1] AS ref,
    (array_agg(metadata->>'utm_source' ORDER BY created_at))[1] AS utm_source,
    (array_agg(metadata->>'utm_campaign' ORDER BY created_at))[1] AS utm_campaign,
    (array_agg(device ORDER BY created_at) FILTER (WHERE device IS NOT NULL))[1] AS device,
    (array_agg(country ORDER BY created_at) FILTER (WHERE country IS NOT NULL))[1] AS country,
    (array_agg(COALESCE(lang, CASE WHEN p LIKE '/ar%' THEN 'ar' ELSE 'en' END) ORDER BY created_at) FILTER (WHERE event = 'page_view'))[1] AS lang,
    bool_or(event = 'page_view') AS viewed,
    bool_or(event = 'page_view' AND metadata->>'new_visitor' = 'true') AS is_new,
    bool_or(event = 'page_view' AND metadata ? 'new_visitor') AS knows_new,
    bool_or(event = 'contact_form_submitted') AS briefed,
    bool_or(event = 'contact_click') AS clicked,
    count(*) FILTER (WHERE event = 'page_view') AS views
  FROM ev
  GROUP BY sid
),
conv AS (SELECT sid FROM sess WHERE briefed OR clicked),
briefs AS (
  SELECT c.* FROM contacts c WHERE c.created_at >= p_since AND c.created_at < p_until
)
SELECT jsonb_build_object(
  'totals', (
    SELECT jsonb_build_object(
      'visitors',       count(DISTINCT vid) FILTER (WHERE viewed),
      'sessions',       count(*) FILTER (WHERE viewed),
      'page_views',     COALESCE(sum(views), 0),
      'new_visitors',   count(DISTINCT vid) FILTER (WHERE is_new),
      'known_new',      count(*) FILTER (WHERE knows_new),
      'single_page',    count(*) FILTER (WHERE viewed AND views = 1),
      'click_sessions', count(*) FILTER (WHERE clicked),
      'brief_sessions', count(*) FILTER (WHERE briefed),
      'converted',      count(*) FILTER (WHERE viewed AND (briefed OR clicked)),
      'briefs',         (SELECT count(*) FROM briefs),
      'engaged_seconds',(SELECT COALESCE(sum((metadata->>'seconds')::numeric), 0) FROM ev WHERE event = 'page_engaged')
    ) FROM sess
  ),
  'daily', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d, 'visitors', v, 'converted', c) ORDER BY d), '[]'::jsonb)
    FROM (
      SELECT (e.created_at AT TIME ZONE 'Asia/Qatar')::date AS d,
             count(DISTINCT e.vid) FILTER (WHERE e.event = 'page_view') AS v,
             count(DISTINCT e.sid) FILTER (WHERE e.event IN ('contact_form_submitted', 'contact_click')) AS c
      FROM ev e GROUP BY 1
    ) x
  ),
  'daily_briefs', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d, 'n', n) ORDER BY d), '[]'::jsonb)
    FROM (SELECT (created_at AT TIME ZONE 'Asia/Qatar')::date AS d, count(*) AS n FROM briefs GROUP BY 1) x
  ),
  'sources', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'ref', ref, 'utm_source', utm_source, 'utm_campaign', utm_campaign,
      'visitors', visitors, 'sessions', sessions, 'briefs', b, 'clicks', c) ORDER BY sessions DESC), '[]'::jsonb)
    FROM (
      SELECT substring(ref FROM '^[a-z]+://([^/:?#]+)') AS ref, utm_source, utm_campaign,
             count(DISTINCT vid) AS visitors, count(*) AS sessions,
             count(*) FILTER (WHERE briefed) AS b, count(*) FILTER (WHERE clicked) AS c
      FROM sess WHERE viewed GROUP BY 1, 2, 3
    ) x
  ),
  'pages', (
    SELECT COALESCE(jsonb_agg(row_to_json(x)::jsonb ORDER BY x.views DESC), '[]'::jsonb)
    FROM (
      SELECT v.path, v.views, v.sessions, COALESCE(g.seconds, 0) AS seconds, g.scroll,
             (SELECT count(DISTINCT e2.sid) FROM ev e2 WHERE e2.event = 'page_view' AND COALESCE(e2.p, '/') = v.path AND e2.sid IN (SELECT sid FROM conv)) AS converted,
             (SELECT count(*) FROM sess s WHERE s.viewed AND s.sid IN (SELECT sid FROM ev e3 WHERE e3.event = 'page_view' AND COALESCE(e3.p, '/') = v.path) AND s.views = 1) AS bounced
      FROM (
        SELECT COALESCE(p, '/') AS path, count(*) AS views, count(DISTINCT sid) AS sessions
        FROM ev WHERE event = 'page_view' GROUP BY 1 ORDER BY 2 DESC LIMIT 40
      ) v
      LEFT JOIN (
        SELECT COALESCE(p, '/') AS path, sum((metadata->>'seconds')::numeric) AS seconds,
               round(avg((metadata->>'scroll')::numeric)) AS scroll
        FROM ev WHERE event = 'page_engaged' GROUP BY 1
      ) g USING (path)
    ) x
  ),
  'form', (
    SELECT jsonb_build_object(
      'contact_sessions', (SELECT count(DISTINCT sid) FROM ev WHERE event = 'page_view' AND p IN ('/contact', '/ar/contact')),
      'contact_by_device', (SELECT COALESCE(jsonb_object_agg(dev, n), '{}'::jsonb) FROM (
          SELECT COALESCE(s.device, 'unknown') AS dev, count(DISTINCT e.sid) AS n FROM ev e JOIN sess s USING (sid)
          WHERE e.event = 'page_view' AND e.p IN ('/contact', '/ar/contact') GROUP BY 1) x),
      'started', (SELECT count(DISTINCT sid) FROM ev WHERE event = 'contact_form_started'),
      'submitted', (SELECT count(DISTINCT sid) FROM ev WHERE event = 'contact_form_submitted'),
      'steps', (SELECT COALESCE(jsonb_agg(jsonb_build_object('field', f, 'device', dev, 'n', n)), '[]'::jsonb) FROM (
          SELECT COALESCE(e.metadata->>'field', CASE e.metadata->>'step' WHEN '1' THEN 'name' WHEN '2' THEN 'email' WHEN '3' THEN 'services' WHEN '4' THEN 'message' END) AS f,
                 COALESCE(s.device, 'unknown') AS dev, count(DISTINCT e.sid) AS n
          FROM ev e JOIN sess s USING (sid)
          WHERE e.event IN ('contact_form_step', 'contact_form_started', 'contact_form_submitted')
          GROUP BY 1, 2
        ) x WHERE f IS NOT NULL),
      'by_device', (SELECT COALESCE(jsonb_agg(jsonb_build_object('event', ev_name, 'device', dev, 'n', n)), '[]'::jsonb) FROM (
          SELECT e.event AS ev_name, COALESCE(s.device, 'unknown') AS dev, count(DISTINCT e.sid) AS n
          FROM ev e JOIN sess s USING (sid)
          WHERE e.event IN ('contact_form_started', 'contact_form_submitted') GROUP BY 1, 2) x),
      'errors', (SELECT COALESCE(jsonb_object_agg(f, n), '{}'::jsonb) FROM (
          SELECT metadata->>'field' AS f, count(*) AS n FROM ev WHERE event = 'contact_form_error' AND metadata ? 'field' GROUP BY 1) x)
    )
  ),
  'clicks', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object('channel', ch, 'location', loc, 'n', n, 'sessions', s)), '[]'::jsonb) FROM (
      SELECT metadata->>'channel' AS ch, COALESCE(metadata->>'location', 'page') AS loc, count(*) AS n, count(DISTINCT sid) AS s
      FROM ev WHERE event = 'contact_click' GROUP BY 1, 2) x
  ),
  'audience', jsonb_build_object(
    'countries', (SELECT COALESCE(jsonb_object_agg(k, n), '{}'::jsonb) FROM (SELECT country AS k, count(DISTINCT vid) AS n FROM sess WHERE viewed AND country IS NOT NULL GROUP BY 1) x),
    'devices',   (SELECT COALESCE(jsonb_object_agg(k, n), '{}'::jsonb) FROM (SELECT device AS k, count(*) AS n FROM sess WHERE viewed AND device IS NOT NULL GROUP BY 1) x),
    'langs',     (SELECT COALESCE(jsonb_object_agg(k, n), '{}'::jsonb) FROM (SELECT lang AS k, count(*) AS n FROM sess WHERE viewed AND lang IS NOT NULL GROUP BY 1) x),
    'lang_converted', (SELECT COALESCE(jsonb_object_agg(k, n), '{}'::jsonb) FROM (SELECT lang AS k, count(*) AS n FROM sess WHERE viewed AND lang IS NOT NULL AND (briefed OR clicked) GROUP BY 1) x),
    'device_converted', (SELECT COALESCE(jsonb_object_agg(k, n), '{}'::jsonb) FROM (SELECT device AS k, count(*) AS n FROM sess WHERE viewed AND device IS NOT NULL AND (briefed OR clicked) GROUP BY 1) x)
  ),
  'vitals', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object('name', name, 'path', path, 'p75', p75, 'n', n, 'poor', poor)), '[]'::jsonb) FROM (
      SELECT metadata->>'name' AS name, COALESCE(p, '/') AS path,
             percentile_cont(0.75) WITHIN GROUP (ORDER BY (metadata->>'value')::numeric) AS p75,
             count(*) AS n, count(*) FILTER (WHERE metadata->>'rating' = 'poor') AS poor
      FROM ev
      WHERE event = 'web_vital' AND metadata->>'name' IN ('LCP', 'INP', 'CLS') AND path IS NOT NULL
        AND metadata ? 'rating'
      GROUP BY 1, 2) x
  ),
  'brief_sources', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object('ref', ref, 'utm_source', utm_source, 'utm_campaign', utm_campaign, 'n', n)), '[]'::jsonb) FROM (
      SELECT substring(referrer FROM '^[a-z]+://([^/:?#]+)') AS ref, utm_source, utm_campaign, count(*) AS n
      FROM briefs WHERE session_id IS NOT NULL GROUP BY 1, 2, 3) x
  ),
  'brief_services', (
    SELECT COALESCE(jsonb_object_agg(svc, n), '{}'::jsonb) FROM (
      SELECT svc, count(*) AS n FROM briefs, unnest(COALESCE(services, '{}')) AS svc GROUP BY 1) x
  )
);
$$;

REVOKE ALL ON FUNCTION public.insights_report(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insights_report(TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;

-- ── lead_journey ───────────────────────────────────────────────────────────
-- What one lead did on the site: their visits, the pages they saw and how
-- they first arrived. Read by the admin Leads screen (signed-in admins only).

CREATE OR REPLACE FUNCTION public.lead_journey(p_contact UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
WITH c AS (SELECT * FROM contacts WHERE id = p_contact),
ev AS (
  SELECT e.* FROM analytics_events e, c
  WHERE (c.visitor_id IS NOT NULL AND e.visitor_id = c.visitor_id)
     OR (c.visitor_id IS NULL AND c.session_id IS NOT NULL AND e.session_id = c.session_id)
)
SELECT jsonb_build_object(
  'referrer', c.referrer,
  'landing_path', c.landing_path,
  'utm_source', c.utm_source,
  'utm_campaign', c.utm_campaign,
  'tracked', c.session_id IS NOT NULL,
  'visits', (SELECT count(DISTINCT session_id) FROM ev WHERE event = 'page_view'),
  'first_seen', (SELECT min(created_at) FROM ev),
  'country', (SELECT country FROM ev WHERE country IS NOT NULL ORDER BY created_at LIMIT 1),
  'device', (SELECT device FROM ev WHERE device IS NOT NULL ORDER BY created_at DESC LIMIT 1),
  'seconds', (SELECT COALESCE(sum((metadata->>'seconds')::numeric), 0) FROM ev WHERE event = 'page_engaged'),
  'pages', (SELECT COALESCE(jsonb_agg(jsonb_build_object('path', path, 'n', n) ORDER BY first), '[]'::jsonb) FROM (
      SELECT COALESCE(NULLIF(rtrim(path, '/'), ''), '/') AS path, count(*) AS n, min(created_at) AS first
      FROM ev WHERE event = 'page_view' AND created_at <= c.created_at + interval '1 hour' GROUP BY 1) x)
)
FROM c;
$$;

REVOKE ALL ON FUNCTION public.lead_journey(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lead_journey(UUID) TO authenticated, service_role;

-- ── Optional: keep raw events for 13 months ────────────────────────────────
-- DELETE FROM public.analytics_events WHERE created_at < now() - interval '13 months';
