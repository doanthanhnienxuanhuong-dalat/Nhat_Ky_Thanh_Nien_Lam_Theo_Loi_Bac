CREATE TABLE IF NOT EXISTS public.story_view_counts (
  story_id TEXT PRIMARY KEY,
  views_count BIGINT NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.story_likes (
  story_id TEXT NOT NULL,
  device_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (story_id, device_id)
);

ALTER TABLE public.story_view_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_likes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.story_view_counts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.story_likes FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_story_view(p_story_id TEXT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_views_count BIGINT;
BEGIN
  IF p_story_id IS NULL OR p_story_id !~ '^[A-Za-z0-9_-]{1,160}$' THEN
    RAISE EXCEPTION 'Invalid story id';
  END IF;

  INSERT INTO public.story_view_counts (story_id, views_count)
  VALUES (p_story_id, 1)
  ON CONFLICT (story_id) DO UPDATE
    SET views_count = story_view_counts.views_count + 1,
        updated_at = NOW()
  RETURNING views_count INTO v_views_count;

  RETURN v_views_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_story_like_state(
  p_story_id TEXT,
  p_device_id UUID
)
RETURNS TABLE (likes_count BIGINT, is_liked BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_story_id IS NULL OR p_story_id !~ '^[A-Za-z0-9_-]{1,160}$' OR p_device_id IS NULL THEN
    RAISE EXCEPTION 'Invalid story reaction request';
  END IF;

  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT,
    EXISTS (
      SELECT 1
      FROM public.story_likes AS own_like
      WHERE own_like.story_id = p_story_id
        AND own_like.device_id = p_device_id
    )
  FROM public.story_likes AS all_likes
  WHERE all_likes.story_id = p_story_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_story_like(
  p_story_id TEXT,
  p_device_id UUID
)
RETURNS TABLE (is_liked BOOLEAN, likes_count BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_is_liked BOOLEAN;
  v_likes_count BIGINT;
BEGIN
  IF p_story_id IS NULL OR p_story_id !~ '^[A-Za-z0-9_-]{1,160}$' OR p_device_id IS NULL THEN
    RAISE EXCEPTION 'Invalid story reaction request';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_story_id || ':' || p_device_id::TEXT, 0));

  DELETE FROM public.story_likes
  WHERE story_id = p_story_id
    AND device_id = p_device_id;

  IF FOUND THEN
    v_is_liked := FALSE;
  ELSE
    INSERT INTO public.story_likes (story_id, device_id)
    VALUES (p_story_id, p_device_id);
    v_is_liked := TRUE;
  END IF;

  SELECT COUNT(*)::BIGINT
  INTO v_likes_count
  FROM public.story_likes
  WHERE story_id = p_story_id;

  RETURN QUERY SELECT v_is_liked, v_likes_count;
END;
$$;

REVOKE ALL ON FUNCTION public.record_story_view(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_story_like_state(TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.toggle_story_like(TEXT, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.record_story_view(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_story_like_state(TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_story_like(TEXT, UUID) TO anon, authenticated;
