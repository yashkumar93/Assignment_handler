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
AS $
  SELECT EXISTS (SELECT 1 FROM private.class_link_instructor WHERE student_id = p_student_id);
$;
REVOKE ALL ON FUNCTION private.can_manage_links(bigint) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.require_link_instructor(p_session_token text)
RETURNS void
LANGUAGE plpgsql
AS $
BEGIN
  IF NOT private.can_manage_links(private.require_valid_student_session(p_session_token)) THEN
    RAISE EXCEPTION 'Only the instructor can manage class links.' USING ERRCODE = 'P0001';
  END IF;
END;
$;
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

CREATE OR REPLACE FUNCTION public.login_student(p_username text, p_password text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_catalog
AS $$
DECLARE
  v_username text := lower(btrim(coalesce(p_username, '')));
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

  DELETE FROM private.student_sessions WHERE expires_at < now();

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
AS $
  UPDATE private.student_sessions ss
  SET expires_at = greatest(ss.expires_at, least(now(), p_active_at) + interval '30 minutes')
  FROM public.students s
  WHERE ss.token_hash = encode(extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256'), 'hex')
    AND ss.student_id = s.id AND s.is_active AND ss.expires_at > now()
  RETURNING ss.expires_at;
$;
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

REVOKE ALL ON FUNCTION public.login_student(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.login_student(text, text) TO anon, authenticated;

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

CREATE OR REPLACE FUNCTION public.read_student_chat(p_session_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM private.require_valid_student_session(p_session_token);
  RETURN (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.id), '[]'::jsonb)
    FROM (SELECT c.id, c.author_id, s.username, c.body, c.created_at
      FROM private.student_chat_messages c JOIN public.students s ON s.id = c.author_id
      ORDER BY c.id DESC LIMIT 100) m);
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
