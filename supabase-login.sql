-- Existing Space databases. Apply together with the /api/login release.
begin;

CREATE TABLE IF NOT EXISTS private.login_attempts (
  username_hash bytea PRIMARY KEY,
  attempts integer NOT NULL,
  reset_at timestamptz NOT NULL
);
ALTER TABLE private.login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.login_attempts FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS login_attempts_reset ON private.login_attempts(reset_at);

CREATE OR REPLACE FUNCTION public.login_student(p_username text, p_password text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_hash bytea := extensions.digest(v_username, 'sha256');
  v_student record;
  v_token text;
  v_token_hash text;
  v_expires_at timestamptz;
BEGIN
  IF v_username = '' OR coalesce(p_password, '') = '' THEN
    RETURN jsonb_build_object(
      'authenticated', false,
      'error', 'Username and password are required.'
    );
  END IF;

  -- Serialize attempts for a username across all server instances.
  DELETE FROM private.login_attempts WHERE reset_at <= now();
  INSERT INTO private.login_attempts AS a (username_hash, attempts, reset_at)
  VALUES (v_hash, 1, now() + interval '1 minute')
  ON CONFLICT (username_hash) DO UPDATE SET attempts = a.attempts + 1
  WHERE a.attempts < 10;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('authenticated', false, 'rate_limited', true);
  END IF;

  SELECT s.id, s.account_code, s.username, s.roll_number, s.avatar_variant, s.avatar_color
  INTO v_student
  FROM public.students s
  JOIN private.student_credentials c ON c.student_id = s.id
  WHERE s.is_active = true
    AND lower(btrim(s.username)) = v_username
    AND c.password_hash = extensions.crypt(p_password, c.password_hash)
  ORDER BY s.id ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'authenticated', false,
      'error', 'Invalid username or password.'
    );
  END IF;

  DELETE FROM private.login_attempts WHERE username_hash = v_hash;
  DELETE FROM private.student_sessions WHERE expires_at < now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');
  v_expires_at := now() + interval '30 minutes';

  INSERT INTO private.student_sessions (student_id, token_hash, expires_at)
  VALUES (v_student.id, v_token_hash, v_expires_at);

  UPDATE public.students
  SET last_login_at = now()
  WHERE id = v_student.id;

  RETURN jsonb_build_object(
    'authenticated', true,
    'student', jsonb_build_object(
      'id', v_student.id,
      'account_code', v_student.account_code,
      'username', v_student.username,
      'roll_number', v_student.roll_number,
      'avatar_variant', v_student.avatar_variant,
      'avatar_color', v_student.avatar_color,
      'can_manage_links', private.can_manage_links(v_student.id)
    ),
    'session_token', v_token,
    'expires_at', v_expires_at
  );
END;
$$;

revoke all on function public.login_student(text,text) from public, anon, authenticated;
grant execute on function public.login_student(text,text) to service_role;
notify pgrst, 'reload schema';
commit;
