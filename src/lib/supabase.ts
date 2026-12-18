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

const STORY_VIEWS_STORAGE_PREFIX = 'dtn_views_';
const STORY_LIKES_STORAGE_KEY = 'dtn_story_likes_v1';
const STORY_VOTER_ID_STORAGE_KEY = 'dtn_story_voter_id_v1';

export interface StoryLikeState {
  likesCount: number;
  isLiked: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toCount(value: unknown): number {
  const count = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error('Supabase returned an invalid counter value.');
  }
  return count;
}

function parseLikeState(value: unknown): StoryLikeState {
  const row = Array.isArray(value) ? value[0] : value;
  if (!isRecord(row) || typeof row.is_liked !== 'boolean') {
    throw new Error('Supabase returned an invalid story reaction.');
  }
  return {
    likesCount: toCount(row.likes_count),
    isLiked: row.is_liked,
  };
}

function readLocalLikes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = JSON.parse(localStorage.getItem(STORY_LIKES_STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function getStoryVoterId(): string {
  if (typeof window === 'undefined') {
    throw new Error('Story reactions are only available in a browser.');
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  try {
    const storedId = localStorage.getItem(STORY_VOTER_ID_STORAGE_KEY);
    if (storedId && uuidPattern.test(storedId)) return storedId;

    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    const voterId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    localStorage.setItem(STORY_VOTER_ID_STORAGE_KEY, voterId);
    return voterId;
  } catch (error) {
    throw new Error('Không thể lưu mã thiết bị để đồng bộ lượt tim.', { cause: error });
  }
}

/**
 * Tăng lượt xem nguyên tử trên Supabase để số liệu được chia sẻ giữa các thiết bị.
 */
export async function incrementStoryViews(storyId: string): Promise<number> {
  if (!storyId) throw new Error('Story id is required.');

  if (!isSupabaseConfigured()) {
    const key = `${STORY_VIEWS_STORAGE_PREFIX}${storyId}`;
    const previousViews = toCount(Number(localStorage.getItem(key) || '0'));
    const localViews = toCount(previousViews + 1);
    localStorage.setItem(key, String(localViews));
    return localViews;
  }

  const { data, error } = await getSupabase().rpc('record_story_view', {
    p_story_id: storyId,
  });
  if (error) throw new Error(`Không thể đồng bộ lượt xem: ${error.message}`);
  return toCount(data);
}

export async function getStoryLikeState(storyId: string): Promise<StoryLikeState> {
  if (!storyId) throw new Error('Story id is required.');

  if (!isSupabaseConfigured()) {
    const liked = readLocalLikes().includes(storyId);
    return { likesCount: liked ? 1 : 0, isLiked: liked };
  }

  const { data, error } = await getSupabase().rpc('get_story_like_state', {
    p_story_id: storyId,
    p_device_id: getStoryVoterId(),
  });
  if (error) throw new Error(`Không thể tải trạng thái lượt tim: ${error.message}`);
  return parseLikeState(data);
}

export async function toggleStoryLike(storyId: string): Promise<StoryLikeState> {
  if (!storyId) throw new Error('Story id is required.');

  if (!isSupabaseConfigured()) {
    const likedStories = readLocalLikes();
    const wasLiked = likedStories.includes(storyId);
    const nextLikes = wasLiked
      ? likedStories.filter((id) => id !== storyId)
      : [...likedStories, storyId];
    localStorage.setItem(STORY_LIKES_STORAGE_KEY, JSON.stringify(nextLikes));
    return { likesCount: wasLiked ? 0 : 1, isLiked: !wasLiked };
  }

  const { data, error } = await getSupabase().rpc('toggle_story_like', {
    p_story_id: storyId,
    p_device_id: getStoryVoterId(),
  });
  if (error) throw new Error(`Không thể cập nhật lượt tim: ${error.message}`);
  return parseLikeState(data);
}
