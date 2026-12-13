-- Additive migration. Execute as Supabase's postgres role in the intended project.
BEGIN;
CREATE SCHEMA IF NOT EXISTS trackmate_admin;
REVOKE ALL ON SCHEMA trackmate_admin FROM PUBLIC, anon, authenticated;

-- Only a rotating browser hash, a fixed route, and counters; no IP, referrer,
-- query string, user agent, or association to a user's account here.
CREATE TABLE IF NOT EXISTS trackmate_admin.daily_visits (
  day date NOT NULL,
  path text NOT NULL,
  visitor text NOT NULL CHECK (visitor ~ '^[a-f0-9]{64}$'),
  views integer NOT NULL DEFAULT 1 CHECK (views > 0),
  last_view_minute timestamptz NOT NULL,
  PRIMARY KEY (day, path, visitor)
);
CREATE TABLE IF NOT EXISTS trackmate_admin.presence (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_seen_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS trackmate_admin_presence_last_seen ON trackmate_admin.presence (last_seen_at);
CREATE TABLE IF NOT EXISTS trackmate_admin.maintenance (
  singleton boolean PRIMARY KEY CHECK (singleton),
  last_day date NOT NULL
);
ALTER TABLE trackmate_admin.daily_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE trackmate_admin.presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE trackmate_admin.maintenance ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.trackmate_record_activity(
  p_path text, p_visitor text, p_user_id uuid
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_now timestamptz := statement_timestamp();
  v_day date := (v_now AT TIME ZONE 'UTC')::date;
  v_minute timestamptz := date_trunc('minute', v_now);
BEGIN
  -- Keep at most 30 UTC days of browser-level counts and 1 day of presence.
  IF NOT EXISTS (SELECT 1 FROM trackmate_admin.maintenance WHERE singleton AND last_day = v_day) THEN
    INSERT INTO trackmate_admin.maintenance (singleton, last_day) VALUES (true, v_day)
      ON CONFLICT (singleton) DO UPDATE SET last_day = excluded.last_day
      WHERE trackmate_admin.maintenance.last_day < excluded.last_day;
    IF FOUND THEN
      DELETE FROM trackmate_admin.daily_visits WHERE day < v_day - 29;
      DELETE FROM trackmate_admin.presence WHERE last_seen_at < v_now - interval '1 day';
    END IF;
  END IF;

  IF p_path IN ('/', '/auth/login', '/auth/signup', '/auth/forgot-password', '/dashboard', '/tasks', '/habits', '/goals', '/calendar', '/notifications', '/profile', '/settings')
      AND p_visitor ~ '^[a-f0-9]{64}$' THEN
    INSERT INTO trackmate_admin.daily_visits (day, path, visitor, last_view_minute)
      VALUES (v_day, p_path, p_visitor, v_minute)
      ON CONFLICT (day, path, visitor) DO UPDATE
        SET views = trackmate_admin.daily_visits.views + 1,
            last_view_minute = excluded.last_view_minute
        WHERE trackmate_admin.daily_visits.last_view_minute < excluded.last_view_minute;
  END IF;

  IF p_user_id IS NOT NULL THEN
    INSERT INTO trackmate_admin.presence (user_id, last_seen_at) VALUES (p_user_id, v_now)
      ON CONFLICT (user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at
      WHERE trackmate_admin.presence.last_seen_at <= v_now - interval '1 minute';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.trackmate_admin_report(p_page integer DEFAULT 1, p_search text DEFAULT '')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH clock AS (
    SELECT statement_timestamp() - interval '15 minutes' AS active_since,
        (statement_timestamp() AT TIME ZONE 'UTC')::date AS today
  ), days AS (
    SELECT today - n AS day FROM clock CROSS JOIN generate_series(0, 6) AS n
  ), visits AS (
    SELECT day, path, visitor, views FROM trackmate_admin.daily_visits
    WHERE day >= (SELECT today - 6 FROM clock)
  ), users_filtered AS (
    SELECT u.id, u.email, u.created_at, u.last_sign_in_at,
      COALESCE(p.last_seen_at >= (SELECT active_since FROM clock), false) AS active
    FROM auth.users u LEFT JOIN trackmate_admin.presence p ON p.user_id = u.id
    WHERE NOT COALESCE(u.is_anonymous, false)
      AND (nullif(trim(p_search), '') IS NULL OR strpos(lower(coalesce(u.email,'')), lower(left(trim(p_search), 150))) > 0)
  )
  SELECT jsonb_build_object(
    'accounts', (SELECT count(*) FROM auth.users WHERE NOT COALESCE(is_anonymous, false)),
    'signedIn', (SELECT count(*) FROM auth.users WHERE last_sign_in_at IS NOT NULL AND NOT COALESCE(is_anonymous, false)),
    'active', (SELECT count(*) FROM trackmate_admin.presence p JOIN auth.users u ON u.id=p.user_id WHERE last_seen_at >= clock.active_since AND NOT COALESCE(u.is_anonymous, false)),
    'views', COALESCE((SELECT sum(views) FROM visits), 0),
    'matched', (SELECT count(*) FROM users_filtered),
    'users', COALESCE((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.active DESC, x.created_at DESC, x.id) FROM (
      SELECT * FROM users_filtered ORDER BY active DESC, created_at DESC, id LIMIT 20 OFFSET ((greatest(1, least(p_page, 100000)) - 1) * 20)
    ) x), '[]'::jsonb),
    'daily', (SELECT jsonb_agg(jsonb_build_object('day', day, 'views', views, 'browsers', browsers) ORDER BY day)
      FROM (SELECT d.day, coalesce(sum(v.views), 0) AS views, count(DISTINCT v.visitor) AS browsers FROM days d LEFT JOIN visits v USING (day) GROUP BY d.day) x),
    'pages', COALESCE((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.views DESC, x.path)
      FROM (SELECT path, sum(views) AS views FROM visits GROUP BY path) x), '[]'::jsonb)
  ) FROM clock;
$$;

REVOKE ALL ON FUNCTION public.trackmate_record_activity(text, text, uuid), public.trackmate_admin_report(integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trackmate_record_activity(text, text, uuid), public.trackmate_admin_report(integer, text) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
