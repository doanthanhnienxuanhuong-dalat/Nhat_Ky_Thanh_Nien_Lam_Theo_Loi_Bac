import { useEffect, useRef, useState } from 'react';
import { Bookmark, BookOpen, Check, Eye, Heart, Share2, X } from 'lucide-react';
import {
  clearStoryReadingProgress,
  getFavoriteIds,
  getReaderFontSize,
  getStoryReadingProgress,
  setReaderFontSize,
  setStoryReadingProgress,
  toggleFavorite
} from '@/lib/storage';
import { getStoryLikeState, incrementStoryViews, isSupabaseConfigured, toggleStoryLike } from '@/lib/supabase';

interface Props {
  storyId: string;
  initialLikesCount?: number;
}

export default function StoryReaderToolbar({ storyId, initialLikesCount = 0 }: Props) {
  const [isFav, setIsFav] = useState(false);
  const [fontSize, setFontSize] = useState(18);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [syncNotice, setSyncNotice] = useState('');
  const [viewsError, setViewsError] = useState('');
  const [likesError, setLikesError] = useState('');
  const [viewsCount, setViewsCount] = useState(0);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isLikeLoading, setIsLikeLoading] = useState(true);
  const [isLikeBusy, setIsLikeBusy] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [savedProgress, setSavedProgress] = useState<number | null>(null);
  const progressRef = useRef(0);
  const hasProgressUpdateRef = useRef(false);
  const baseLikesCount = Number.isFinite(initialLikesCount) ? Math.max(0, Math.trunc(initialLikesCount)) : 0;

  useEffect(() => {
    let active = true;
    setIsFav(getFavoriteIds().includes(storyId));
    setSyncNotice(isSupabaseConfigured() ? '' : 'Chưa kết nối Supabase: lượt xem và lượt tim chỉ lưu trên thiết bị này.');
    setViewsCount(0);
    setLikesCount(0);
    setIsLiked(false);
    setIsLikeLoading(true);
    setViewsError('');
    setLikesError('');
    incrementStoryViews(storyId)
      .then((count) => {
        if (active) setViewsCount(count);
      })
      .catch(() => {
        if (active) setViewsError('Chưa thể đồng bộ lượt xem. Hãy kiểm tra kết nối, cấu hình Supabase và migration.');
      });
    getStoryLikeState(storyId)
      .then((state) => {
        if (!active) return;
        setLikesCount(state.likesCount);
        setIsLiked(state.isLiked);
      })
      .catch(() => {
        if (active) setLikesError('Chưa thể tải lượt tim. Hãy kiểm tra kết nối, cấu hình Supabase và migration.');
      })
      .finally(() => {
        if (active) setIsLikeLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storyId]);

  useEffect(() => {
    const storedProgress = getStoryReadingProgress(storyId);
    setSavedProgress(storedProgress !== null && storedProgress >= 0.02 && storedProgress < 0.95 ? storedProgress : null);
    progressRef.current = 0;
    hasProgressUpdateRef.current = false;

    const savedFontSize = getReaderFontSize();
    setFontSize(savedFontSize);
    const contentEl = document.getElementById('story-body-content');
    if (contentEl) {
      contentEl.style.fontSize = `${savedFontSize}px`;
      contentEl.style.lineHeight = '1.75';
    }

    let saveTimer: number | undefined;
    const persistProgress = () => {
      if (!hasProgressUpdateRef.current) return;
      if (progressRef.current >= 0.95) {
        clearStoryReadingProgress(storyId);
      } else {
        setStoryReadingProgress(storyId, progressRef.current);
      }
    };
    const updateProgress = () => {
      const article = document.getElementById('story-body-content');
      if (!article) return;
      const articleTop = article.getBoundingClientRect().top + window.scrollY;
      const scrollableHeight = article.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0
        ? Math.max(0, Math.min(1, (window.scrollY - articleTop) / scrollableHeight))
        : 0;
      progressRef.current = progress;
      hasProgressUpdateRef.current = true;
      setReadProgress(Math.round(progress * 100));
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(persistProgress, 500);
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('pagehide', persistProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('pagehide', persistProgress);
      window.clearTimeout(saveTimer);
      persistProgress();
    };
  }, [storyId]);

  const handleToggleFav = () => {
    setIsFav(toggleFavorite(storyId));
  };

  const handleToggleLike = async () => {
    setIsLikeBusy(true);
    setLikesError('');
    try {
      const state = await toggleStoryLike(storyId);
      setLikesCount(state.likesCount);
      setIsLiked(state.isLiked);
    } catch {
      setLikesError('Chưa thể cập nhật lượt tim. Hãy kiểm tra kết nối, cấu hình Supabase và migration.');
    } finally {
      setIsLikeBusy(false);
    }
  };

  const handleChangeFontSize = (delta: number) => {
    const next = Math.min(28, Math.max(14, fontSize + delta));
    setFontSize(next);
    setReaderFontSize(next);
    const contentEl = document.getElementById('story-body-content');
    if (contentEl) {
      contentEl.style.fontSize = `${next}px`;
      contentEl.style.lineHeight = '1.75';
    }
  };

  const handleResumeReading = () => {
    const article = document.getElementById('story-body-content');
    if (!article || savedProgress === null) return;
    const articleTop = article.getBoundingClientRect().top + window.scrollY;
    const scrollableHeight = Math.max(0, article.scrollHeight - window.innerHeight);
    progressRef.current = savedProgress;
    hasProgressUpdateRef.current = true;
    window.scrollTo({
      top: articleTop + savedProgress * scrollableHeight,
      behavior: 'smooth'
    });
    setSavedProgress(null);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2500);
        })
        .catch(() => setStatusMessage('Không thể sao chép liên kết trên thiết bị này.'));
    } else {
      setStatusMessage('Trình duyệt này chưa hỗ trợ sao chép liên kết.');
    }
  };

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent pointer-events-none" aria-label={`Tiến độ đọc ${readProgress}%`}>
        <div
          className="h-full bg-gradient-to-r from-red-700 via-amber-500 to-red-700 transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>
      <div className="sticky top-24 z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-md flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-600" aria-label={`${viewsCount} lượt xem`}>
          <Eye className="w-4 h-4 text-red-700" />
          <span>{viewsCount.toLocaleString('vi-VN')} lượt xem</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200" role="group" aria-label="Điều chỉnh cỡ chữ">
          <button
            type="button"
            onClick={() => handleChangeFontSize(-2)}
            disabled={fontSize <= 14}
            className="px-2.5 py-1.5 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 font-bold text-xs transition-colors"
            title="Giảm cỡ chữ"
            aria-label="Giảm cỡ chữ"
          >
            A-
          </button>
          <span className="text-[11px] font-bold text-slate-500 px-1 min-w-[36px] text-center" aria-live="polite">
            {fontSize}px
          </span>
          <button
            type="button"
            onClick={() => handleChangeFontSize(2)}
            disabled={fontSize >= 28}
            className="px-2.5 py-1.5 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 font-bold text-xs transition-colors"
            title="Tăng cỡ chữ"
            aria-label="Tăng cỡ chữ"
          >
            A+
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={isLikeLoading || isLikeBusy}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-60 disabled:cursor-wait ${
              isLiked
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-700'
            }`}
            aria-label={`${isLiked ? 'Bỏ thả tim' : 'Thả tim'} — ${(baseLikesCount + likesCount).toLocaleString('vi-VN')} lượt tim`}
            aria-pressed={isLiked}
            aria-busy={isLikeLoading || isLikeBusy}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
            <span>{(baseLikesCount + likesCount).toLocaleString('vi-VN')}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFav}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              isFav
                ? 'bg-redflag-50 border-redflag-300 text-redflag-700'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
            aria-pressed={isFav}
          >
            <Bookmark className={`w-4 h-4 ${isFav ? 'fill-redflag-600 text-redflag-600' : ''}`} />
            <span>{isFav ? 'Đã lưu' : 'Lưu lại'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700 transition-all"
          >
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Đã sao chép!' : 'Chia sẻ'}</span>
          </button>
        </div>

        {(statusMessage || syncNotice || viewsError || likesError) && (
          <div className="w-full space-y-1 text-xs text-amber-800" role="status">
            {[statusMessage, syncNotice, viewsError, likesError].filter(Boolean).map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}
        {savedProgress !== null && (
          <div className="w-full flex items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2">
            <span className="text-xs text-amber-950">
              Bạn đã đọc đến {Math.round(savedProgress * 100)}% bài viết.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={handleResumeReading} className="inline-flex items-center gap-1.5 text-xs font-bold text-red-800 hover:text-red-950">
                <BookOpen className="w-3.5 h-3.5" />
                Đọc tiếp
              </button>
              <button type="button" onClick={() => setSavedProgress(null)} className="p-1 text-slate-500 hover:text-slate-900" aria-label="Đóng gợi ý đọc tiếp">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
