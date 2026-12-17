import { useEffect, useRef, useState } from 'react';
import { Bookmark, BookOpen, Check, Pause, Play, Share2, Volume2, VolumeX, X } from 'lucide-react';
import {
  clearStoryReadingProgress,
  getFavoriteIds,
  getReaderFontSize,
  getStoryReadingProgress,
  setReaderFontSize,
  setStoryReadingProgress,
  toggleFavorite
} from '@/lib/storage';

interface Props {
  storyId: string;
  storyTitle: string;
  storyContent: string;
}

export default function StoryReaderToolbar({ storyId, storyTitle, storyContent }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [fontSize, setFontSize] = useState(18);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [savedProgress, setSavedProgress] = useState<number | null>(null);
  const speechRunIdRef = useRef(0);
  const progressRef = useRef(0);
  const hasProgressUpdateRef = useRef(false);

  useEffect(() => {
    setIsFav(getFavoriteIds().includes(storyId));

    return () => {
      speechRunIdRef.current += 1;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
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

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setStatusMessage('Trình duyệt này chưa hỗ trợ chức năng đọc bài.');
      return;
    }

    if (isPlaying) {
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
      return;
    }

    const parsedContent = new DOMParser().parseFromString(storyContent || '', 'text/html');
    const extracted = (parsedContent.body.textContent || '')
      .replace(/(?:^|\s)#{1,6}\s/g, ' ')
      .replace(/(?:^|\s)>\s/g, ' ')
      .replace(/\[([^\]]+)\]\((?:https?:\/\/[^)]+)\)/g, '$1')
      .replace(/[*_~`]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const fullText = [storyTitle, extracted].filter(Boolean).join('. ');
    const sentences = fullText.match(/[^.!?。！？]+[.!?。！？]?/g) || [];
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      for (const word of sentence.trim().split(/\s+/)) {
        if (!word) continue;
        if (currentChunk && `${currentChunk} ${word}`.length > 180) {
          chunks.push(currentChunk);
          currentChunk = word;
        } else {
          currentChunk = currentChunk ? `${currentChunk} ${word}` : word;
        }
      }
    }
    if (currentChunk) chunks.push(currentChunk);

    if (chunks.length === 0) {
      setStatusMessage('Bài viết chưa có nội dung để đọc.');
      return;
    }

    setStatusMessage('');
    setIsPlaying(true);
    setIsPaused(false);
    const runId = ++speechRunIdRef.current;
    let chunkIndex = 0;

    const speakNextChunk = () => {
      if (runId !== speechRunIdRef.current) return;
      if (chunkIndex >= chunks.length) {
        setIsPlaying(false);
        setIsPaused(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex++]);
      utterance.lang = 'vi-VN';
      utterance.rate = 0.95;
      const vietnameseVoice = window.speechSynthesis
        .getVoices()
        .find((voice) => voice.lang.toLowerCase().startsWith('vi'));
      if (vietnameseVoice) utterance.voice = vietnameseVoice;
      utterance.onend = speakNextChunk;
      utterance.onerror = (event) => {
        if (runId !== speechRunIdRef.current || event.error === 'canceled' || event.error === 'interrupted') return;
        setIsPlaying(false);
        setIsPaused(false);
        setStatusMessage('Không thể phát giọng đọc. Vui lòng thử lại.');
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNextChunk();
  };

  const handleStopSpeech = () => {
    speechRunIdRef.current += 1;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const handleToggleFav = () => {
    setIsFav(toggleFavorite(storyId));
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
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleSpeech}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            isPlaying
              ? 'bg-amber-100 text-amber-900 border border-amber-300'
              : 'bg-doan-50 hover:bg-doan-100 text-doan-900 border border-doan-200'
          }`}
          aria-label={isPlaying ? (isPaused ? 'Tiếp tục đọc bài' : 'Tạm dừng đọc bài') : 'Nghe đọc bài'}
        >
          {isPlaying ? (isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />) : <Volume2 className="w-4 h-4 text-doan-700" />}
          <span>{isPlaying ? (isPaused ? 'Tiếp tục' : 'Tạm dừng') : 'Nghe đọc bài'}</span>
        </button>
        {isPlaying && (
          <button
            type="button"
            onClick={handleStopSpeech}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700"
            aria-label="Dừng đọc bài"
          >
            <VolumeX className="w-4 h-4" />
            <span>Dừng</span>
          </button>
        )}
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

      {statusMessage && (
        <p className="w-full text-xs text-amber-800" role="status">{statusMessage}</p>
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
