import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Story } from './storage';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = (import.meta as any).env?.PUBLIC_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.PUBLIC_SUPABASE_ANON_KEY || '';

  if (typeof window !== 'undefined') {
    const localUrl = localStorage.getItem('cfg_supabase_url');
    const localKey = localStorage.getItem('cfg_supabase_anon_key');
    if (localUrl && localKey) {
      return { url: localUrl, anonKey: localKey };
    }
  }

  return {
    url: envUrl || 'https://kkdtokkukihazazdgoaw.supabase.co',
    anonKey: envKey || 'sb_publishable_O6sB4iCDp18xNsRvko20Gw_EyknauFj'
  };
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return (
    Boolean(cfg.url && cfg.anonKey) &&
    cfg.url !== 'https://placeholder.supabase.co' &&
    cfg.anonKey !== 'placeholder-anon-key'
  );
}

let _supabaseClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!_supabaseClient) {
    _supabaseClient = createClient(cfg.url, cfg.anonKey);
  }
  return _supabaseClient;
}

export const supabase = getSupabase();

/**
 * SQL SCHEMA CHUẨN ĐỂ COPY DÁN VÀO SUPABASE SQL EDITOR
 */
export const SUPABASE_SQL_SCHEMA = `
-- 1. BẢNG STORIES: Lưu trữ nhật ký và câu chuyện lịch sử
CREATE TABLE IF NOT EXISTS public.stories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  narrator_name TEXT,
  contributor_name TEXT,
  contributor_phone TEXT,
  contributor_role TEXT,
  unit_type TEXT,
  contributor_unit TEXT,
  to_dan_pho TEXT,
  summary TEXT,
  body TEXT NOT NULL,
  category_id TEXT,
  category_name TEXT,
  province_code TEXT,
  province_name TEXT,
  event_year INTEGER,
  period TEXT,
  media_type TEXT DEFAULT 'article',
  video_url TEXT,
  audio_url TEXT,
  cover_url TEXT,
  images JSONB DEFAULT '[]'::jsonb,
  historical_characters JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
  reject_reason TEXT,
  read_minutes INTEGER DEFAULT 3,
  likes_count INTEGER DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bổ sung cột mới nếu bảng đã được tạo từ phiên bản cũ
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS contributor_phone TEXT;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS contributor_role TEXT;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS unit_type TEXT;

-- 2. BẢNG HISTORICAL_CHARACTERS: Lưu trữ nhân vật lịch sử
CREATE TABLE IF NOT EXISTS public.characters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  birth_year TEXT,
  hometown TEXT,
  biography TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BẬT ROW LEVEL SECURITY (RLS) VÀ CẤP QUYỀN ĐỌC/GHI
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read approved stories" ON public.stories;
CREATE POLICY "Public read approved stories" ON public.stories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public insert new stories" ON public.stories;
CREATE POLICY "Public insert new stories" ON public.stories
  FOR INSERT WITH CHECK (status IN ('pending', 'draft') OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public update stories" ON public.stories;
CREATE POLICY "Authenticated admin update stories" ON public.stories
  FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public delete stories" ON public.stories;
CREATE POLICY "Authenticated admin delete stories" ON public.stories
  FOR DELETE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public read characters" ON public.characters;
CREATE POLICY "Public read characters" ON public.characters
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public insert characters" ON public.characters;
CREATE POLICY "Public insert characters" ON public.characters
  FOR INSERT WITH CHECK (true);

-- 4. STORAGE BUCKET LƯU ẢNH KỶ VẬT (KHI KHÔNG DÙNG CLOUDINARY)
INSERT INTO storage.buckets (id, name, public)
VALUES ('story-images', 'story-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read story images" ON storage.objects;
CREATE POLICY "Public read story images" ON storage.objects
  FOR SELECT USING (bucket_id = 'story-images');

DROP POLICY IF EXISTS "Public upload story images" ON storage.objects;
CREATE POLICY "Public upload story images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'story-images');
`;

let _lastSupabaseError = '';
export function getLastSupabaseError(): string {
  return _lastSupabaseError;
}

/**
 * Lưu hoặc đồng bộ một Story lên Supabase
 */
export async function saveStoryToSupabase(story: Story): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  _lastSupabaseError = '';
  try {
    const client = getSupabase();
    const payload = {
      id: story.id,
      slug: story.slug,
      title: story.title,
      narrator_name: story.narrator_name,
      contributor_name: story.contributor_name,
      contributor_phone: story.contributor_phone || '',
      contributor_role: story.contributor_role || '',
      unit_type: story.unit_type || 'tdp',
      contributor_unit: story.contributor_unit,
      to_dan_pho: story.to_dan_pho,
      summary: story.summary,
      body: story.body,
      category_id: story.category_id,
      category_name: story.category_name,
      province_code: story.province_code,
      province_name: story.province_name,
      event_year: story.event_year,
      period: story.period,
      media_type: story.media_type || 'article',
      video_url: story.video_url,
      audio_url: story.audio_url,
      cover_url: story.cover_url,
      images: story.images || [],
      historical_characters: story.historical_characters || [],
      status: story.status,
      reject_reason: story.reject_reason,
      read_minutes: story.read_minutes,
      likes_count: story.likes_count || 0,
      published_at: story.published_at || null,
      created_at: story.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (story.status === 'approved' || story.status === 'rejected') {
      const { data: updatedRows, error: updateErr } = await client
        .from('stories')
        .update(payload)
        .eq('id', story.id)
        .select('id');

      if (!updateErr && updatedRows && updatedRows.length > 0) {
        return true;
      }
    }

    const { error } = await client.from('stories').upsert(payload);
    if (error) {
      _lastSupabaseError = error.message;
      console.warn('Lỗi Supabase upsert story:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Không thể kết nối Supabase:', err);
    return false;
  }
}

/**
 * Xóa một Story khỏi Supabase
 */
export async function deleteStoryFromSupabase(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const client = getSupabase();
    const { error } = await client.from('stories').delete().eq('id', id);
    if (error) {
      console.warn('Lỗi Supabase delete story:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Không thể xóa trên Supabase:', err);
    return false;
  }
}

const STORY_SUMMARY_COLUMNS = [
  'id',
  'slug',
  'title',
  'narrator_name',
  'contributor_name',
  'contributor_phone',
  'contributor_role',
  'unit_type',
  'contributor_unit',
  'to_dan_pho',
  'summary',
  'category_id',
  'category_name',
  'province_code',
  'province_name',
  'event_year',
  'period',
  'media_type',
  'cover_url',
  'status',
  'reject_reason',
  'read_minutes',
  'likes_count',
  'published_at',
  'created_at'
].join(', ');

/**
 * Tải danh sách tóm tắt Story từ Supabase (không tải body & images nặng)
 * Giúp hàng nghìn người cùng truy cập thư viện mượt mà và tiết kiệm băng thông.
 */
export async function fetchStoriesSummaryFromSupabase(includeUnpublished = false): Promise<Story[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const client = getSupabase();
    let query = client
      .from('stories')
      .select(STORY_SUMMARY_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(500);

    if (!includeUnpublished) {
      query = query.eq('status', 'approved');
    }

    const { data, error } = await query;
    if (error || !data) {
      console.warn('Lỗi tải danh sách stories từ Supabase:', error?.message);
      return null;
    }
    return (data as unknown as Partial<Story>[]).map((row) => ({
      ...(row as Story),
      body: row.body || '',
    }));
  } catch (err) {
    console.warn('Lỗi kết nối Supabase:', err);
    return null;
  }
}

/**
 * Tải đầy đủ một Story (bao gồm body & images) khi người dùng bấm vào đọc hoặc Admin thẩm định
 */
export async function fetchStoryBySlugFromSupabase(slugOrId: string): Promise<Story | null> {
  if (!isSupabaseConfigured() || !slugOrId) return null;
  try {
    const client = getSupabase();
    const { data, error } = await client
      .from('stories')
      .select('*')
      .or(`slug.eq.${slugOrId},id.eq.${slugOrId}`)
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return data as Story;
  } catch (err) {
    console.warn('Lỗi tải chi tiết story từ Supabase:', err);
    return null;
  }
}

/**
 * Tải danh sách Story từ Supabase (hỗ trợ cả chế độ đầy đủ cho Admin hoặc tóm tắt)
 */
export async function fetchStoriesFromSupabase(includeUnpublished = false): Promise<Story[] | null> {
  return fetchStoriesSummaryFromSupabase(includeUnpublished);
}

/**
 * Upload ảnh trực tiếp lên Supabase Storage bucket "story-images"
 * Dùng làm phương án lưu ảnh CDN miễn phí ngay trên Supabase nếu chưa cấu hình Cloudinary.
 */
export async function uploadImageToSupabaseStorage(dataUrlOrBlob: Blob | string): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    let blob: Blob;
    if (typeof dataUrlOrBlob === 'string') {
      const res = await fetch(dataUrlOrBlob);
      blob = await res.blob();
    } else {
      blob = dataUrlOrBlob;
    }

    const client = getSupabase();
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    const filePath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await client.storage.from('story-images').upload(filePath, blob, {
      contentType: blob.type || 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });

    if (error) {
      console.warn('Lỗi upload ảnh lên Supabase Storage:', error.message);
      return null;
    }

    const { data: pub } = client.storage.from('story-images').getPublicUrl(filePath);
    return pub?.publicUrl || null;
  } catch (err) {
    console.warn('Không thể upload ảnh Supabase Storage:', err);
    return null;
  }
}

/**
 * Tăng lượt đọc thực tế (views_count) cho bài viết trên Supabase & LocalStorage
 */
export async function incrementStoryViews(storyId: string): Promise<number> {
  const key = `dtn_views_${storyId}`;
  let localViews = 1;
  if (typeof window !== 'undefined') {
    localViews = Number(localStorage.getItem(key) || '0') + 1;
    localStorage.setItem(key, String(localViews));
  }

  if (!isSupabaseConfigured()) return localViews;
  try {
    const client = getSupabase();
    const { data } = await client
      .from('stories')
      .select('views_count')
      .eq('id', storyId)
      .limit(1)
      .maybeSingle();

    const nextViews = ((data as any)?.views_count || 0) + 1;
    await client.from('stories').update({ views_count: nextViews }).eq('id', storyId);
    return nextViews;
  } catch {
    return localViews;
  }
}
