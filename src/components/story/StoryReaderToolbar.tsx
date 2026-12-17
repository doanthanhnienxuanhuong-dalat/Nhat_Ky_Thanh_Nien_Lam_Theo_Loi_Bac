import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Bookmark, Share2, ZoomIn, ZoomOut, Check } from 'lucide-react';
import { toggleFavorite, getFavoriteIds } from '@/lib/storage';

interface Props {
  storyId: string;
  storyTitle: string;
  storyContent: string;
}

export default function StoryReaderToolbar({ storyId, storyTitle, storyContent }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [fontSize, setFontSize] = useState(18); // Default font size in px
  const [copied, setCopied] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsStateRef = useRef<{ cancelled: boolean }>({ cancelled: false });

  useEffect(() => {
    const favs = getFavoriteIds();
    setIsFav(favs.includes(storyId));

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [storyId]);

  // Chia văn bản thành các đoạn ~180 ký tự để Google TTS đọc mượt mà
  const splitTextForTTS = (text: string): string[] => {
    const sentences = text.split(/(?<=[.!?。\n])\s+/);
    const chunks: string[] = [];
    let current = '';
    for (const s of sentences) {
      if ((current + ' ' + s).trim().length <= 180) {
        current = (current + ' ' + s).trim();
      } else {
        if (current) chunks.push(current);
        if (s.length <= 180) {
          current = s;
        } else {
          const words = s.split(' ');
          let part = '';
          for (const w of words) {
            if ((part + ' ' + w).trim().length <= 180) {
              part = (part + ' ' + w).trim();
            } else {
              if (part) chunks.push(part);
              part = w;
            }
          }
          current = part;
        }
      }
    }
    if (current) chunks.push(current);
    return chunks;
  };

  // Điều khiển Giọng đọc Tiếng Việt (ưu tiên Google Translate TTS, fallback Web Speech API)
  const handleToggleSpeech = () => {
    if (isPlaying) {
      ttsStateRef.current.cancelled = true;
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = '';
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      return;
    }

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = storyContent || '';
    const extracted = (tempDiv.textContent || tempDiv.innerText || '')
      .replace(/[#*>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const fullText = `${storyTitle}. ${extracted}`;
    const chunks = splitTextForTTS(fullText);
    if (chunks.length === 0) return;

    ttsStateRef.current.cancelled = false;
    setIsPlaying(true);

    let idx = 0;
    const playNext = () => {
      if (ttsStateRef.current.cancelled || idx >= chunks.length) {
        setIsPlaying(false);
        return;
      }
      const chunk = chunks[idx++];
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=vi&client=tw-ob`;
      const audioEl = audioElRef.current;
      if (!audioEl) {
        setIsPlaying(false);
        return;
      }
      audioEl.src = url;
      audioEl.onended = playNext;
      audioEl.onerror = () => {
        if ('speechSynthesis' in window && !ttsStateRef.current.cancelled) {
          const u = new SpeechSynthesisUtterance(chunk);
          u.lang = 'vi-VN';
          u.rate = 0.95;
          const voices = window.speechSynthesis.getVoices();
          const viVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith('vi') && v.name.toLowerCase().includes('google')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('vi') && v.name.toLowerCase().includes('hoaimy')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
          if (viVoice) u.voice = viVoice;
          u.onend = playNext;
          u.onerror = () => setIsPlaying(false);
          window.speechSynthesis.speak(u);
        } else {
          setIsPlaying(false);
        }
      };
      audioEl.play().catch(() => {
        audioEl.onerror?.(new Event('error'));
      });
    };

    playNext();
  };

  const handleToggleFav = () => {
    const state = toggleFavorite(storyId);
    setIsFav(state);
  };

  const handleChangeFontSize = (delta: number) => {
    const next = Math.min(28, Math.max(14, fontSize + delta));
    setFontSize(next);
    const contentEl = document.getElementById('story-body-content');
    if (contentEl) {
      contentEl.style.fontSize = `${next}px`;
      contentEl.style.lineHeight = '1.75';
      contentEl.querySelectorAll('p, li, blockquote, span, div').forEach((el) => {
        (el as HTMLElement).style.fontSize = `${next}px`;
      });
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="sticky top-24 z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-md flex flex-wrap items-center justify-between gap-3 mb-8">
      <audio ref={audioElRef} referrerPolicy="no-referrer" className="hidden" />
      
      {/* Nhóm Nghe đọc bằng giọng nói */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleSpeech}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            isPlaying 
              ? 'bg-redflag-700 text-white animate-pulse' 
              : 'bg-doan-50 hover:bg-doan-100 text-doan-900 border border-doan-200'
          }`}
          title="Đọc to nội dung bằng Web Speech API"
        >
          {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-doan-700" />}
          <span>{isPlaying ? 'Dừng đọc' : 'Nghe đọc bài'}</span>
        </button>
      </div>

      {/* Nhóm chỉnh cỡ chữ (A- / A+) */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => handleChangeFontSize(-1)}
          className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition-colors"
          title="Giảm cỡ chữ"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-slate-600 px-2 select-none">
          {fontSize}px
        </span>
        <button
          onClick={() => handleChangeFontSize(1)}
          className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition-colors"
          title="Tăng cỡ chữ"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>

      {/* Nhóm Yêu thích & Chia sẻ */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleFav}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            isFav 
              ? 'bg-redflag-50 border-redflag-300 text-redflag-700' 
              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isFav ? 'fill-redflag-600 text-redflag-600' : ''}`} />
          <span>{isFav ? 'Đã lưu' : 'Lưu lại'}</span>
        </button>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700 transition-all"
        >
          {copied ? <Check className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4" />}
          <span>{copied ? 'Đã sao chép!' : 'Chia sẻ'}</span>
        </button>
      </div>

    </div>
  );
}

