-- Apply after the private admin and email OTP migrations.
BEGIN;
CREATE TABLE IF NOT EXISTS trackmate_admin.authenticator (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  factor_id uuid NOT NULL,
  encrypted_seed text NOT NULL,
  last_step bigint NOT NULL,
  recovery_proofs text[] NOT NULL CHECK (cardinality(recovery_proofs) <= 10)
);
CREATE TABLE IF NOT EXISTS trackmate_admin.authenticator_attempts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL,
  count integer NOT NULL CHECK (count BETWEEN 1 AND 8)
);
CREATE TABLE IF NOT EXISTS trackmate_admin.authenticator_setup (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  setup_id uuid NOT NULL,
  encrypted_seed text NOT NULL,
  expires_at timestamptz NOT NULL,
  replaces uuid
);
ALTER TABLE trackmate_admin.authenticator ENABLE ROW LEVEL SECURITY;
ALTER TABLE trackmate_admin.authenticator_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE trackmate_admin.authenticator_setup ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.trackmate_authenticator_state(p_user uuid, p_session uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('factor', (SELECT jsonb_build_object('factorId',factor_id,'encryptedSeed',encrypted_seed)
      FROM trackmate_admin.authenticator WHERE user_id = p_user),
    'setup', (SELECT jsonb_build_object('setupId',setup_id,'encryptedSeed',encrypted_seed,'replacement',replaces IS NOT NULL)
      FROM trackmate_admin.authenticator_setup WHERE user_id = p_user AND session_id = p_session AND expires_at > statement_timestamp()));
$$;

CREATE OR REPLACE FUNCTION public.trackmate_authenticator_attempt(p_user uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO trackmate_admin.authenticator_attempts AS a (user_id,started_at,count) VALUES (p_user,now(),1)
  ON CONFLICT(user_id) DO UPDATE SET
    started_at = CASE WHEN a.started_at <= now() - interval '10 minutes' THEN now() ELSE a.started_at END,
    count = CASE WHEN a.started_at <= now() - interval '10 minutes' THEN 1 ELSE a.count + 1 END
  WHERE a.started_at <= now() - interval '10 minutes' OR a.count < 8;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.trackmate_authenticator_setup(
  p_user uuid, p_session uuid, p_setup uuid, p_encrypted text, p_recovery_proof text DEFAULT NULL
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE existing_factor uuid;
BEGIN
  -- Serialize setup, verification and recovery per owner.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  SELECT factor_id INTO existing_factor FROM trackmate_admin.authenticator WHERE user_id = p_user;
  IF existing_factor IS NOT NULL THEN
    IF p_recovery_proof IS NULL OR p_recovery_proof !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
    UPDATE trackmate_admin.authenticator SET recovery_proofs = array_remove(recovery_proofs,p_recovery_proof)
      WHERE user_id = p_user AND p_recovery_proof = ANY(recovery_proofs);
    IF NOT FOUND THEN RETURN false; END IF;
  ELSIF p_recovery_proof IS NOT NULL THEN RETURN false;
  END IF;
  INSERT INTO trackmate_admin.authenticator_setup (user_id, session_id, setup_id, encrypted_seed, expires_at, replaces)
    VALUES (p_user,p_session,p_setup,p_encrypted,now()+interval '10 minutes',existing_factor)
    ON CONFLICT(user_id) DO UPDATE SET session_id=excluded.session_id, setup_id=excluded.setup_id,
      encrypted_seed=excluded.encrypted_seed,expires_at=excluded.expires_at,replaces=excluded.replaces;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.trackmate_authenticator_confirm(
  p_user uuid, p_session uuid, p_setup uuid, p_step bigint, p_backup_proofs text[]
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE pending trackmate_admin.authenticator_setup%ROWTYPE;
DECLARE existing_factor uuid;
BEGIN
  IF cardinality(p_backup_proofs) IS DISTINCT FROM 8 OR EXISTS (
    SELECT 1 FROM unnest(p_backup_proofs) AS proof WHERE proof IS NULL OR proof !~ '^[a-f0-9]{64}$'
  ) THEN RETURN false;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  SELECT * INTO pending FROM trackmate_admin.authenticator_setup
    WHERE user_id = p_user AND session_id = p_session AND setup_id = p_setup AND expires_at > now();
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT factor_id INTO existing_factor FROM trackmate_admin.authenticator WHERE user_id = p_user;
  IF existing_factor IS DISTINCT FROM pending.replaces THEN RETURN false; END IF;
  INSERT INTO trackmate_admin.authenticator(user_id,factor_id,encrypted_seed,last_step,recovery_proofs)
    VALUES (p_user,pending.setup_id,pending.encrypted_seed,p_step,p_backup_proofs)
    ON CONFLICT(user_id) DO UPDATE SET factor_id=excluded.factor_id,encrypted_seed=excluded.encrypted_seed,
      last_step=excluded.last_step,recovery_proofs=excluded.recovery_proofs;
  DELETE FROM trackmate_admin.authenticator_setup WHERE user_id = p_user;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.trackmate_authenticator_accept(p_user uuid, p_factor uuid, p_step bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  UPDATE trackmate_admin.authenticator SET last_step=p_step WHERE user_id=p_user AND factor_id=p_factor AND last_step < p_step;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.trackmate_authenticator_state(uuid,uuid), public.trackmate_authenticator_attempt(uuid), public.trackmate_authenticator_setup(uuid,uuid,uuid,text,text), public.trackmate_authenticator_confirm(uuid,uuid,uuid,bigint,text[]), public.trackmate_authenticator_accept(uuid,uuid,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.trackmate_authenticator_state(uuid,uuid), public.trackmate_authenticator_attempt(uuid), public.trackmate_authenticator_setup(uuid,uuid,uuid,text,text), public.trackmate_authenticator_confirm(uuid,uuid,uuid,bigint,text[]), public.trackmate_authenticator_accept(uuid,uuid,bigint) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
