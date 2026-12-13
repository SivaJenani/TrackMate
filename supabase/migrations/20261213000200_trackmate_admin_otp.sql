-- Apply after the TrackMate admin activity migration. Never store a raw OTP.
BEGIN;
CREATE TABLE IF NOT EXISTS trackmate_admin.email_challenges (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  validity timestamptz NOT NULL,
  proof text NOT NULL CHECK (proof ~ '^[a-f0-9]{64}$'),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5)
);
ALTER TABLE trackmate_admin.email_challenges ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.trackmate_admin_email_challenge(p_user uuid, p_session uuid, p_action text, p_proof text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE current_proof text;
BEGIN
  IF p_proof IS NULL OR p_proof !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
  IF p_action = 'send' THEN
    DELETE FROM trackmate_admin.email_challenges WHERE validity < now() - interval '10 minutes';
    INSERT INTO trackmate_admin.email_challenges AS c (user_id, session_id, validity, proof)
      VALUES (p_user, p_session, now() + interval '10 minutes', p_proof)
      ON CONFLICT(user_id) DO UPDATE SET session_id = excluded.session_id, validity = excluded.validity,
        proof = excluded.proof, attempts = 0 WHERE c.validity <= now() + interval '9 minutes';
    RETURN FOUND;
  ELSIF p_action = 'cancel' THEN
    DELETE FROM trackmate_admin.email_challenges WHERE user_id = p_user AND session_id = p_session AND proof = p_proof;
    RETURN FOUND;
  ELSIF p_action = 'verify' THEN
    -- The update locks this row so concurrent attempts cannot redeem it twice.
    UPDATE trackmate_admin.email_challenges SET attempts = attempts + 1
      WHERE user_id = p_user AND session_id = p_session AND validity > now() AND attempts < 5
      RETURNING proof INTO current_proof;
    IF NOT FOUND OR current_proof <> p_proof THEN RETURN false; END IF;
    DELETE FROM trackmate_admin.email_challenges WHERE user_id = p_user AND session_id = p_session;
    RETURN FOUND;
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.trackmate_admin_email_challenge(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trackmate_admin_email_challenge(uuid, uuid, text, text) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
