-- ==============================================================================
-- SUPABASE SCHEMA FOR STUDENT PORTAL AUTH & CLASSROOM LINKS
-- Applied to Supabase project via migrations:
--   1. create_student_auth_schema
--   2. seed_student_accounts
--   3. add_private_rls_policies_for_lint_cleanliness
--   4. lock_class_links_behind_login
-- ==============================================================================


-- 1. Create table for live class links
CREATE TABLE IF NOT EXISTS public.class_links (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT DEFAULT 'Shared by instructor during class',
  tag TEXT DEFAULT 'Live Resource',
  category TEXT DEFAULT 'web',
  pinned BOOLEAN DEFAULT false,
  added_at TEXT DEFAULT 'Class Resource',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.class_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.class_links FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Allow public read access" ON public.class_links;
DROP POLICY IF EXISTS "Allow public insert access" ON public.class_links;
DROP POLICY IF EXISTS "Allow public update access" ON public.class_links;
DROP POLICY IF EXISTS "Allow public delete access" ON public.class_links;
DROP POLICY IF EXISTS "Deny direct client access to class_links" ON public.class_links;

CREATE POLICY "Deny direct client access to class_links"
  ON public.class_links
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'class_links'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.class_links;
  END IF;
END
$$;

-- ==============================================================================
-- 2. STUDENT LOGIN TABLES & AUTH RPCs
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.students (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_code text NOT NULL UNIQUE,
  username text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS roll_number text,
  ADD COLUMN IF NOT EXISTS avatar_variant integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS avatar_color text;

CREATE INDEX IF NOT EXISTS idx_students_username_lower
  ON public.students (lower(btrim(username)));

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.students FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Deny direct client access to students" ON public.students;
CREATE POLICY "Deny direct client access to students"
  ON public.students
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE TABLE IF NOT EXISTS private.student_credentials (
  student_id bigint PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.student_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.student_credentials FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Deny all access to student_credentials" ON private.student_credentials;
CREATE POLICY "Deny all access to student_credentials"
  ON private.student_credentials
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

CREATE TABLE IF NOT EXISTS private.student_sessions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Cap sessions issued by the former 30-day policy when upgrading.
UPDATE private.student_sessions SET expires_at = now() + interval '30 minutes'
WHERE expires_at > now() + interval '30 minutes';

CREATE INDEX IF NOT EXISTS idx_student_sessions_student_id
  ON private.student_sessions (student_id);

CREATE INDEX IF NOT EXISTS idx_student_sessions_expires_at
  ON private.student_sessions (expires_at);

ALTER TABLE private.student_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.student_sessions FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Deny all access to student_sessions" ON private.student_sessions;
CREATE POLICY "Deny all access to student_sessions"
  ON private.student_sessions
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

CREATE OR REPLACE FUNCTION private.require_valid_student_session(p_session_token text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_token text := btrim(coalesce(p_session_token, ''));
  v_token_hash text;
  v_student_id bigint;
BEGIN
  IF v_token = '' THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');

  SELECT s.id
  INTO v_student_id
  FROM private.student_sessions ss
  JOIN public.students s ON s.id = ss.student_id
  WHERE ss.token_hash = v_token_hash
    AND ss.expires_at > now()
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  RETURN v_student_id;
END;
$$;

REVOKE ALL ON FUNCTION private.require_valid_student_session(text) FROM PUBLIC, anon, authenticated;

-- One administrator-selected portal account can manage classroom links.
CREATE TABLE IF NOT EXISTS private.class_link_instructor (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  student_id bigint NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE
);
REVOKE ALL ON private.class_link_instructor FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.can_manage_links(p_student_id bigint)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM private.class_link_instructor WHERE student_id = p_student_id);
$$;
REVOKE ALL ON FUNCTION private.can_manage_links(bigint) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.require_link_instructor(p_session_token text)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT private.can_manage_links(private.require_valid_student_session(p_session_token)) THEN
    RAISE EXCEPTION 'Only the instructor can manage class links.' USING ERRCODE = 'P0001';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION private.require_link_instructor(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_class_links(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
BEGIN
  PERFORM private.require_valid_student_session(p_session_token);

  RETURN (
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', cl.id,
          'title', cl.title,
          'url', cl.url,
          'description', cl.description,
          'tag', cl.tag,
          'category', cl.category,
          'pinned', cl.pinned,
          'added_at', cl.added_at,
          'created_at', cl.created_at
        )
        ORDER BY cl.pinned DESC, cl.created_at DESC
      ),
      '[]'::jsonb
    )
    FROM public.class_links cl
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_class_link(p_session_token text, p_link jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_row jsonb;
  v_url text := btrim(coalesce(p_link->>'url', ''));
BEGIN
  PERFORM private.require_link_instructor(p_session_token);

  IF v_url = '' THEN
    RAISE EXCEPTION 'Link URL or content is required.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.class_links (
    id,
    title,
    url,
    description,
    tag,
    category,
    pinned,
    added_at
  )
  VALUES (
    coalesce(nullif(btrim(p_link->>'id'), ''), gen_random_uuid()::text),
    coalesce(nullif(btrim(p_link->>'title'), ''), 'Resource Link'),
    v_url,
    coalesce(p_link->>'description', 'Shared by instructor during class'),
    coalesce(nullif(btrim(p_link->>'tag'), ''), 'Live Resource'),
    coalesce(nullif(btrim(p_link->>'category'), ''), 'web'),
    coalesce((p_link->>'pinned')::boolean, false),
    coalesce(nullif(btrim(p_link->>'added_at'), ''), 'Class Resource')
  )
  RETURNING to_jsonb(public.class_links.*) INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_class_links_bulk(p_session_token text, p_links jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM private.require_link_instructor(p_session_token);

  IF p_links IS NULL OR jsonb_typeof(p_links) <> 'array' OR jsonb_array_length(p_links) = 0 THEN
    RETURN '[]'::jsonb;
  END IF;

  WITH inserted AS (
    INSERT INTO public.class_links (
      id,
      title,
      url,
      description,
      tag,
      category,
      pinned,
      added_at
    )
    SELECT
      coalesce(nullif(btrim(elem->>'id'), ''), gen_random_uuid()::text),
      coalesce(nullif(btrim(elem->>'title'), ''), 'Resource Link'),
      btrim(elem->>'url'),
      coalesce(elem->>'description', 'Shared by instructor during class'),
      coalesce(nullif(btrim(elem->>'tag'), ''), 'Live Resource'),
      coalesce(nullif(btrim(elem->>'category'), ''), 'web'),
      coalesce((elem->>'pinned')::boolean, false),
      coalesce(nullif(btrim(elem->>'added_at'), ''), 'Class Resource')
    FROM jsonb_array_elements(p_links) AS elem
    WHERE nullif(btrim(coalesce(elem->>'url', '')), '') IS NOT NULL
    RETURNING to_jsonb(public.class_links.*) AS row_data
  )
  SELECT coalesce(jsonb_agg(row_data), '[]'::jsonb)
  INTO v_rows
  FROM inserted;

  RETURN v_rows;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_class_link(p_session_token text, p_id text, p_updates jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_row jsonb;
  v_updates jsonb := coalesce(p_updates, '{}'::jsonb);
BEGIN
  PERFORM private.require_link_instructor(p_session_token);

  UPDATE public.class_links
  SET
    pinned = CASE WHEN v_updates ? 'pinned' THEN coalesce((v_updates->>'pinned')::boolean, pinned) ELSE pinned END,
    title = CASE WHEN v_updates ? 'title' THEN coalesce(nullif(btrim(v_updates->>'title'), ''), title) ELSE title END,
    url = CASE WHEN v_updates ? 'url' THEN coalesce(nullif(btrim(v_updates->>'url'), ''), url) ELSE url END,
    description = CASE WHEN v_updates ? 'description' THEN coalesce(v_updates->>'description', description) ELSE description END,
    tag = CASE WHEN v_updates ? 'tag' THEN coalesce(nullif(btrim(v_updates->>'tag'), ''), tag) ELSE tag END,
    category = CASE WHEN v_updates ? 'category' THEN coalesce(nullif(btrim(v_updates->>'category'), ''), category) ELSE category END
  WHERE id = p_id
  RETURNING to_jsonb(public.class_links.*) INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_class_link(p_session_token text, p_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
BEGIN
  PERFORM private.require_link_instructor(p_session_token);

  DELETE FROM public.class_links
  WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_class_links(p_session_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
BEGIN
  PERFORM private.require_link_instructor(p_session_token);

  DELETE FROM public.class_links
  WHERE id IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.get_class_links(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_class_links(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.create_class_link(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_class_link(text, jsonb) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.create_class_links_bulk(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_class_links_bulk(text, jsonb) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.update_class_link(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_class_link(text, text, jsonb) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.delete_class_link(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_class_link(text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.clear_class_links(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_class_links(text) TO anon, authenticated;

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

CREATE OR REPLACE FUNCTION public.record_student_activity(p_session_token text, p_active_at timestamptz)
RETURNS timestamptz
LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  UPDATE private.student_sessions ss
  SET expires_at = greatest(ss.expires_at, least(now(), p_active_at) + interval '30 minutes')
  FROM public.students s
  WHERE ss.token_hash = encode(extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256'), 'hex')
    AND ss.student_id = s.id AND s.is_active AND ss.expires_at > now()
  RETURNING ss.expires_at;
$$;
REVOKE ALL ON FUNCTION public.record_student_activity(text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_student_activity(text, timestamptz) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_student_session(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_token text := btrim(coalesce(p_session_token, ''));
  v_token_hash text;
  v_row record;
BEGIN
  IF v_token = '' THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');

  SELECT s.id, s.account_code, s.username, s.roll_number, s.avatar_variant, s.avatar_color, ss.expires_at
  INTO v_row
  FROM private.student_sessions ss
  JOIN public.students s ON s.id = ss.student_id
  WHERE ss.token_hash = v_token_hash
    AND ss.expires_at > now()
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'student', jsonb_build_object(
      'id', v_row.id,
      'account_code', v_row.account_code,
      'username', v_row.username,
      'roll_number', v_row.roll_number,
      'avatar_variant', v_row.avatar_variant,
      'avatar_color', v_row.avatar_color,
      'can_manage_links', private.can_manage_links(v_row.id)
    ),
    'expires_at', v_row.expires_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.logout_student(p_session_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_token text := btrim(coalesce(p_session_token, ''));
  v_token_hash text;
BEGIN
  IF v_token = '' THEN
    RETURN;
  END IF;

  v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');
  DELETE FROM private.student_sessions WHERE token_hash = v_token_hash;
END;
$$;

REVOKE ALL ON FUNCTION public.login_student(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.login_student(text, text) TO service_role;

REVOKE ALL ON FUNCTION public.verify_student_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_student_session(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.logout_student(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.logout_student(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.save_student_profile(
  p_session_token text, p_roll_number text, p_variant integer, p_color text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  student_id bigint := private.require_valid_student_session(p_session_token);
BEGIN
  IF p_variant IS NULL OR p_variant < 0 OR p_color IS NULL OR p_color !~ '^[a-f0-9]{6}$'
    OR length(btrim(p_roll_number)) > 64 THEN
    RAISE EXCEPTION 'Invalid profile settings.';
  END IF;
  UPDATE public.students SET roll_number = nullif(btrim(p_roll_number), ''),
    avatar_variant = p_variant, avatar_color = p_color WHERE id = student_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.change_student_password(
  p_session_token text, p_current text, p_new text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  account_id bigint := private.require_valid_student_session(p_session_token);
BEGIN
  IF p_new IS NULL OR length(p_new) < 8 OR octet_length(p_new) > 72 THEN
    RAISE EXCEPTION 'Use at least 8 characters and at most 72 bytes.';
  END IF;
  IF p_new = p_current THEN
    RAISE EXCEPTION 'Choose a password different from your current password.';
  END IF;
  UPDATE private.student_credentials SET password_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 12)),
    updated_at = now() WHERE student_id = account_id AND password_hash = extensions.crypt(p_current, password_hash);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Current password is incorrect.';
  END IF;
  DELETE FROM private.student_sessions WHERE student_id = account_id AND
    token_hash <> encode(extensions.digest(convert_to(btrim(p_session_token), 'UTF8'), 'sha256'), 'hex');
END;
$$;

REVOKE ALL ON FUNCTION public.save_student_profile(text, text, integer, text),
  public.change_student_password(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_student_profile(text, text, integer, text),
  public.change_student_password(text, text, text) TO anon, authenticated;

-- Student chat: one shared room, accessible through verified portal sessions.
CREATE TABLE IF NOT EXISTS private.student_chat_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id bigint NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (author_id, request_id)
);
REVOKE ALL ON private.student_chat_messages FROM PUBLIC, anon, authenticated;
ALTER TABLE private.student_chat_messages ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.read_student_chat(p_session_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM private.require_valid_student_session(p_session_token);
  RETURN (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.id), '[]'::jsonb)
    FROM (SELECT c.id, c.author_id, s.username, c.body, c.created_at, c.pinned
      FROM private.student_chat_messages c JOIN public.students s ON s.id = c.author_id
      WHERE c.pinned OR c.id IN (SELECT id FROM private.student_chat_messages ORDER BY id DESC LIMIT 100)) m);
END;
$$;

CREATE OR REPLACE FUNCTION public.post_student_chat(p_session_token text, p_body text, p_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  account_id bigint := private.require_valid_student_session(p_session_token);
BEGIN
  INSERT INTO private.student_chat_messages(author_id, body, request_id)
  VALUES (account_id, btrim(p_body), p_request_id)
  ON CONFLICT (author_id, request_id) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.read_student_chat(text), public.post_student_chat(text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_student_chat(text), public.post_student_chat(text,text,uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.pin_student_chat(p_session_token text, p_id bigint, p_pinned boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM private.require_valid_student_session(p_session_token);
  UPDATE private.student_chat_messages SET pinned = p_pinned WHERE id = p_id;
END;
$$;

CREATE TABLE IF NOT EXISTS private.study_usage (
  student_id bigint PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  minute timestamptz NOT NULL,
  requests integer NOT NULL
);
REVOKE ALL ON private.study_usage FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.reserve_study_question(p_session_token text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  INSERT INTO private.study_usage AS usage VALUES (
    private.require_valid_student_session(p_session_token), date_trunc('minute', now()), 1
  ) ON CONFLICT (student_id) DO UPDATE SET minute = excluded.minute,
    requests = CASE WHEN usage.minute = excluded.minute THEN usage.requests + 1 ELSE 1 END
    WHERE usage.minute < excluded.minute OR usage.requests < 8;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.pin_student_chat(text,bigint,boolean), public.reserve_study_question(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pin_student_chat(text,bigint,boolean), public.reserve_study_question(text) TO anon, authenticated;

-- 8. INSTRUCTOR DASHBOARD & MANUAL ASSESSMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS private.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  track text NOT NULL DEFAULT 'Frontend Development',
  assessment_type text NOT NULL DEFAULT 'theory',
  description text NOT NULL DEFAULT '',
  instructions text NOT NULL DEFAULT '',
  resource_url text NOT NULL DEFAULT '',
  due_at timestamptz,
  points integer NOT NULL DEFAULT 100 CHECK (points BETWEEN 1 AND 1000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by bigint NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.assessments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.assessments FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS "Deny all access to assessments" ON private.assessments;
CREATE POLICY "Deny all access to assessments"
  ON private.assessments FOR ALL TO public USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.get_instructor_dashboard(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  instructor_id bigint;
  student_rows jsonb;
  assessment_rows jsonb;
  link_count integer;
BEGIN
  instructor_id := private.require_valid_student_session(p_session_token);
  IF NOT private.can_manage_links(instructor_id) THEN
    RAISE EXCEPTION 'Only the instructor can view the dashboard.' USING ERRCODE = 'P0001';
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.created_at DESC), '[]'::jsonb)
  INTO student_rows
  FROM (
    SELECT id, username, roll_number, is_active, last_login_at, created_at
    FROM public.students
    ORDER BY created_at DESC
  ) s;

  SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.updated_at DESC), '[]'::jsonb)
  INTO assessment_rows
  FROM private.assessments a;

  SELECT count(*)::integer INTO link_count FROM public.class_links;

  RETURN jsonb_build_object(
    'instructor', (SELECT jsonb_build_object('id', id, 'username', username)
                   FROM public.students WHERE id = instructor_id),
    'students', student_rows,
    'assessments', assessment_rows,
    'resource_count', link_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_instructor_assessment(
  p_session_token text, p_assessment jsonb
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  instructor_id bigint;
  created_row private.assessments;
  title_value text := btrim(coalesce(p_assessment->>'title', ''));
  points_value integer := coalesce(nullif(p_assessment->>'points', '')::integer, 100);
  status_value text := coalesce(nullif(p_assessment->>'status', ''), 'draft');
BEGIN
  instructor_id := private.require_valid_student_session(p_session_token);
  IF NOT private.can_manage_links(instructor_id) THEN
    RAISE EXCEPTION 'Only the instructor can create assessments.' USING ERRCODE = 'P0001';
  END IF;
  IF title_value = '' OR length(title_value) > 160 THEN
    RAISE EXCEPTION 'Assessment title is required.' USING ERRCODE = '22023';
  END IF;
  IF points_value < 1 OR points_value > 1000 THEN
    RAISE EXCEPTION 'Points must be between 1 and 1000.' USING ERRCODE = '22023';
  END IF;
  IF status_value NOT IN ('draft', 'published') THEN
    RAISE EXCEPTION 'Assessment status is invalid.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO private.assessments (
    title, track, assessment_type, description, instructions, resource_url,
    due_at, points, status, created_by
  ) VALUES (
    title_value,
    coalesce(nullif(btrim(p_assessment->>'track'), ''), 'Frontend Development'),
    coalesce(nullif(btrim(p_assessment->>'assessment_type'), ''), 'theory'),
    coalesce(p_assessment->>'description', ''),
    coalesce(p_assessment->>'instructions', ''),
    coalesce(p_assessment->>'resource_url', ''),
    nullif(p_assessment->>'due_at', '')::timestamptz,
    points_value,
    status_value,
    instructor_id
  ) RETURNING * INTO created_row;

  RETURN to_jsonb(created_row);
END;
$$;

REVOKE ALL ON FUNCTION public.get_instructor_dashboard(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_instructor_dashboard(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.create_instructor_assessment(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_instructor_assessment(text, jsonb) TO anon, authenticated;

-- Timed class polls. Existing installations can run this section on its own.
CREATE TABLE IF NOT EXISTS private.class_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL CHECK (length(question) BETWEEN 1 AND 240),
  choices text[] NOT NULL CHECK (cardinality(choices) BETWEEN 2 AND 8),
  closes_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS private.class_poll_votes (
  poll_id uuid NOT NULL REFERENCES private.class_polls(id) ON DELETE CASCADE,
  student_id bigint NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  choice integer NOT NULL CHECK (choice BETWEEN 1 AND 8),
  PRIMARY KEY (poll_id, student_id)
);
REVOKE ALL ON private.class_polls, private.class_poll_votes FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_class_poll(
  p_session_token text, p_question text, p_choices text[], p_minutes integer
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  labels text[];
BEGIN
  PERFORM private.require_link_instructor(p_session_token);
  SELECT array_agg(btrim(label) ORDER BY pos) INTO labels
    FROM unnest(p_choices) WITH ORDINALITY AS options(label, pos);
  IF coalesce(length(btrim(p_question)), 0) NOT BETWEEN 1 AND 240
    OR coalesce(cardinality(labels), 0) NOT BETWEEN 2 AND 8
    OR EXISTS (SELECT FROM unnest(labels) x WHERE coalesce(length(x), 0) NOT BETWEEN 1 AND 100)
    OR cardinality(labels) <> (SELECT count(DISTINCT lower(x)) FROM unnest(labels) x)
    OR coalesce(p_minutes, 0) NOT BETWEEN 1 AND 10080 THEN
    RAISE EXCEPTION 'Check the question, distinct choices, and duration.';
  END IF;
  INSERT INTO private.class_polls(question, choices, closes_at)
    VALUES (btrim(p_question), labels, clock_timestamp() + make_interval(mins => p_minutes));
END;
$$;

CREATE OR REPLACE FUNCTION public.vote_class_poll(p_session_token text, p_poll_id uuid, p_choice integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  voter bigint := private.require_valid_student_session(p_session_token);
BEGIN
  INSERT INTO private.class_poll_votes(poll_id, student_id, choice)
    SELECT id, voter, p_choice FROM private.class_polls
    WHERE id = p_poll_id AND closes_at > clock_timestamp() AND p_choice BETWEEN 1 AND cardinality(choices)
    ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vote unavailable. The poll may have closed or your vote was already recorded.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.read_class_polls(p_session_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  viewer bigint := private.require_valid_student_session(p_session_token);
  checked_at timestamptz := clock_timestamp();
BEGIN
  RETURN jsonb_build_object('server_time', checked_at, 'polls', (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'question', p.question, 'choices', p.choices, 'closes_at', p.closes_at,
      'my_choice', v.choice,
      'results', CASE WHEN p.closes_at <= checked_at THEN (
        SELECT jsonb_agg(coalesce(t.votes, 0) ORDER BY i)
        FROM generate_subscripts(p.choices, 1) i
        LEFT JOIN (SELECT choice, count(*) AS votes FROM private.class_poll_votes
                   WHERE poll_id = p.id GROUP BY choice) t ON t.choice = i
      ) END
    ) ORDER BY p.created_at DESC), '[]'::jsonb)
    FROM private.class_polls p LEFT JOIN private.class_poll_votes v
      ON v.poll_id = p.id AND v.student_id = viewer
  ));
END;
$$;
REVOKE ALL ON FUNCTION public.create_class_poll(text,text,text[],integer),
  public.vote_class_poll(text,uuid,integer), public.read_class_polls(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_class_poll(text,text,text[],integer),
  public.vote_class_poll(text,uuid,integer), public.read_class_polls(text) TO anon, authenticated;

-- Live presentation rating. Run this section on an existing portal database.
CREATE TABLE IF NOT EXISTS private.presentation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id text NOT NULL DEFAULT 'shared' CHECK (class_id = 'shared'),
  presenter_id bigint NOT NULL REFERENCES public.students(id),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 150),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','live','closed')),
  created_by bigint NOT NULL REFERENCES public.students(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  closed_at timestamptz,
  graph_topic uuid NOT NULL DEFAULT gen_random_uuid()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_live_presentation_per_class
  ON private.presentation_events(class_id) WHERE status = 'live';
CREATE TABLE IF NOT EXISTS private.presentation_ratings (
  event_id uuid NOT NULL REFERENCES private.presentation_events(id),
  rater_id bigint NOT NULL REFERENCES public.students(id),
  score smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(event_id,rater_id)
);
REVOKE ALL ON private.presentation_events, private.presentation_ratings FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.manage_presentation(
  p_session_token text, p_action text, p_id uuid DEFAULT NULL,
  p_presenter bigint DEFAULT NULL, p_title text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  actor bigint := private.require_valid_student_session(p_session_token);
BEGIN
  IF NOT private.can_manage_links(actor) THEN RAISE EXCEPTION 'Instructor access required.'; END IF;
  IF p_action IN ('create','edit') THEN
    IF coalesce(length(btrim(p_title)),0) NOT BETWEEN 1 AND 150 OR NOT EXISTS (
      SELECT FROM public.students WHERE id=p_presenter AND is_active AND id<>actor
    ) THEN RAISE EXCEPTION 'Choose an active presenter and a title of up to 150 characters.'; END IF;
  END IF;
  CASE p_action
    WHEN 'create' THEN
      INSERT INTO private.presentation_events(presenter_id,title,created_by) VALUES(p_presenter,btrim(p_title),actor);
    WHEN 'edit' THEN
      UPDATE private.presentation_events SET presenter_id=p_presenter,title=btrim(p_title) WHERE id=p_id AND status='draft';
    WHEN 'delete' THEN
      DELETE FROM private.presentation_events WHERE id=p_id AND status='draft';
    WHEN 'start' THEN
      UPDATE private.presentation_events e SET status='live',started_at=clock_timestamp()
      WHERE id=p_id AND status='draft' AND EXISTS (
        SELECT FROM public.students s WHERE s.id=e.presenter_id AND s.is_active AND s.id<>actor);
    WHEN 'close' THEN
      UPDATE private.presentation_events SET status='closed',closed_at=clock_timestamp() WHERE id=p_id AND status='live';
    ELSE RAISE EXCEPTION 'Unknown presentation action.';
  END CASE;
  IF NOT FOUND THEN RAISE EXCEPTION 'The event or presenter has changed. Refresh and try again.'; END IF;
  IF p_action IN ('start','close') THEN
    PERFORM realtime.send('{}'::jsonb,'refresh','presentation-class',false);
  END IF;
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Close the current live rating first.';
END;
$$;

CREATE OR REPLACE FUNCTION public.rate_presentation(p_session_token text,p_id uuid,p_score integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  actor bigint := private.require_valid_student_session(p_session_token);
  live private.presentation_events;
BEGIN
  -- Compatible across voters; closing must wait for in-flight submissions.
  SELECT * INTO live FROM private.presentation_events WHERE id=p_id AND status='live' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Rating has closed.'; END IF;
  IF actor=live.presenter_id OR private.can_manage_links(actor) THEN RAISE EXCEPTION 'Only audience students can rate.'; END IF;
  IF coalesce(p_score,0) NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Choose a whole mark from 1 to 5.'; END IF;
  INSERT INTO private.presentation_ratings(event_id,rater_id,score) VALUES(p_id,actor,p_score)
  ON CONFLICT(event_id,rater_id) DO UPDATE SET score=excluded.score,updated_at=clock_timestamp();
  PERFORM realtime.send('{}'::jsonb,'refresh',live.graph_topic::text,false);
END;
$$;

CREATE OR REPLACE FUNCTION public.read_presentations(p_session_token text,p_details boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  actor bigint := private.require_valid_student_session(p_session_token);
  instructor boolean := private.can_manage_links(actor);
  live_id uuid;
BEGIN
  SELECT id INTO live_id FROM private.presentation_events WHERE status='live';
  IF NOT p_details THEN RETURN jsonb_build_object('live_id',live_id); END IF;
  RETURN jsonb_build_object('live_id',live_id,'instructor',instructor,
    'roster',CASE WHEN instructor THEN (SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id',id,'name',username,'roll',roll_number) ORDER BY username,id),'[]'::jsonb)
      FROM public.students WHERE is_active AND id<>actor) END,
    'events',(SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id',e.id,'presenter_id',e.presenter_id,'presenter',s.username,'title',e.title,'status',e.status,
      'closed_at',e.closed_at,'mine',CASE WHEN e.status='live' THEN (SELECT score FROM private.presentation_ratings
        WHERE event_id=e.id AND rater_id=actor) END,
      'average',CASE WHEN instructor OR e.status='closed' THEN totals.average END,
      'submitted',CASE WHEN instructor OR e.status='closed' THEN totals.n END,
      'eligible',CASE WHEN instructor AND e.status='live' THEN (SELECT count(*) FROM public.students
        WHERE is_active AND id NOT IN (actor,e.presenter_id)) END,
      'graph_topic',CASE WHEN instructor AND e.status='live' THEN e.graph_topic END,
      'bars',CASE WHEN instructor AND e.status='live' THEN totals.bars END
    ) ORDER BY coalesce(e.closed_at,e.started_at,e.created_at) DESC),'[]'::jsonb)
    FROM private.presentation_events e JOIN public.students s ON s.id=e.presenter_id
    LEFT JOIN LATERAL (SELECT round(avg(score),2) average,count(*) n,
      ARRAY[count(*) FILTER(WHERE score=1),count(*) FILTER(WHERE score=2),count(*) FILTER(WHERE score=3),
            count(*) FILTER(WHERE score=4),count(*) FILTER(WHERE score=5)] bars
      FROM private.presentation_ratings WHERE event_id=e.id AND (instructor OR e.status='closed')) totals ON true
    WHERE instructor OR e.status<>'draft'));
END;
$$;
REVOKE ALL ON FUNCTION public.manage_presentation(text,text,uuid,bigint,text),
 public.rate_presentation(text,uuid,integer), public.read_presentations(text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_presentation(text,text,uuid,bigint,text),
 public.rate_presentation(text,uuid,integer), public.read_presentations(text,boolean) TO anon, authenticated;
