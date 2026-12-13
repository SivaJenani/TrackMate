-- Optional rollback after disabling the analytics flag and reverting the app.
-- This removes THIS FEATURE ONLY and permanently deletes its measurements.
BEGIN;
DROP FUNCTION IF EXISTS public.trackmate_authenticator_state(uuid,uuid), public.trackmate_authenticator_attempt(uuid), public.trackmate_authenticator_setup(uuid,uuid,uuid,text,text), public.trackmate_authenticator_confirm(uuid,uuid,uuid,bigint,text[]), public.trackmate_authenticator_accept(uuid,uuid,bigint);
DROP TABLE IF EXISTS trackmate_admin.authenticator_setup;
DROP TABLE IF EXISTS trackmate_admin.authenticator_attempts;
DROP TABLE IF EXISTS trackmate_admin.authenticator;
DROP FUNCTION IF EXISTS public.trackmate_admin_email_challenge(uuid, uuid, text, text);
DROP TABLE IF EXISTS trackmate_admin.email_challenges;
DROP FUNCTION IF EXISTS public.trackmate_record_activity(text, text, uuid);
DROP FUNCTION IF EXISTS public.trackmate_admin_report(integer, text);
DROP TABLE IF EXISTS trackmate_admin.maintenance;
DROP TABLE IF EXISTS trackmate_admin.presence;
DROP TABLE IF EXISTS trackmate_admin.daily_visits;
DROP SCHEMA IF EXISTS trackmate_admin;
NOTIFY pgrst, 'reload schema';
COMMIT;
