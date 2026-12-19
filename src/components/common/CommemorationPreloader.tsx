import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { withBase } from '@/lib/utils';

export default function CommemorationPreloader() {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem('anniversary_80_khang_chien_dismissed') !== 'true') {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || closing || !cardRef.current) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scope = cardRef.current;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    if (reduceMotion) {
      gsap.set(scope.querySelectorAll('[data-book-reveal]'), { opacity: 1 });
      return;
    }

    tl.set(scope, { perspective: 1800 })
      .from(scope, { opacity: 0, scale: 0.94, duration: 0.45 })
      .from('[data-book-left]', {
        rotateY: -78,
        transformOrigin: '100% 50%',
        x: 55,
        opacity: 0,
        duration: 1.05,
      }, 0.18)
      .from('[data-book-right]', {
        rotateY: 48,
        transformOrigin: '0% 50%',
        x: -25,
        opacity: 0,
        duration: 0.95,
      }, 0.32)
      .from('[data-book-reveal]', {
        y: 18,
        opacity: 0,
        filter: 'blur(8px)',
        stagger: 0.16,
        duration: 0.72,
      }, 0.72)
      .from('[data-book-button]', {
        y: 12,
        opacity: 0,
        scale: 0.94,
        duration: 0.55,
      }, 1.25);

    return () => {
      tl.kill();
    };
  }, [visible, closing]);

  useEffect(() => {
    if (!visible) return;
    const card = cardRef.current;
    if (!card) return;

    const checkAtEnd = () => {
      const remaining = card.scrollHeight - card.scrollTop - card.clientHeight;
      if (remaining <= 24) setHasReachedEnd(true);
    };

    const timer = window.setTimeout(checkAtEnd, 350);
    card.addEventListener('scroll', checkAtEnd, { passive: true });
    return () => {
      window.clearTimeout(timer);
      card.removeEventListener('scroll', checkAtEnd);
    };
  }, [visible]);

  const dismiss = () => {
    if (closing) return;
    setClosing(true);
    sessionStorage.setItem('anniversary_80_khang_chien_dismissed', 'true');
    window.setTimeout(() => setVisible(false), 380);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thông điệp kỷ niệm 80 năm Ngày Toàn quốc kháng chiến"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#160606]/75 p-3 backdrop-blur-md sm:p-6 ${
        closing ? 'anniversary-overlay-leave' : 'anniversary-overlay-enter'
      }`}
    >
      <div
        ref={cardRef}
        className={`commemoration-scroll relative w-full max-w-[960px] max-h-[calc(100dvh-1.5rem)] scroll-smooth overflow-y-auto overscroll-contain rounded-[20px] border border-amber-200/70 bg-[#fffaf0] shadow-[0_30px_100px_rgba(0,0,0,0.58)] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[28px] ${
          closing ? 'anniversary-card-leave' : 'anniversary-card-enter'
        }`}
      >
        <div>
          <div
            data-book-left
            className="relative aspect-[16/10] w-full overflow-hidden border-b border-amber-800/30 bg-[#f7f0df]"
          >
            <img
              src={withBase('/images/thoi-hoa-lua/80-nam-ngay-toan-quoc-khang-chien.png')}
              alt="80 năm Ngày Toàn quốc kháng chiến 1946-2026"
              className="absolute inset-0 h-full w-full object-contain"
            />
          </div>

          <div
            data-book-right
            className="relative flex flex-col justify-start bg-[#fffaf0] px-5 pb-7 pt-6 text-[#35110f] sm:px-10 sm:pb-9 sm:pt-8 lg:px-14"
          >
            <div className="relative mx-auto w-full max-w-3xl">
              <div data-book-reveal className="mb-2.5 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.20em] text-red-800 sm:text-xs">
                <span className="h-px w-9 bg-amber-500" />
                <span>Thông điệp kỷ niệm</span>
              </div>

              <h2 data-book-reveal className="font-serif text-[22px] font-black leading-[1.16] text-[#5c1714] sm:text-3xl lg:text-[38px]">
                80 năm Ngày Toàn quốc kháng chiến
              </h2>

              <p data-book-reveal className="mt-2.5 font-serif text-[13px] font-bold italic leading-relaxed text-red-700 sm:text-base lg:text-lg">
                Phát huy tinh thần độc lập, tự chủ trong kỷ nguyên mới
              </p>

              <div data-book-reveal className="mt-3 h-px bg-gradient-to-r from-amber-500 via-amber-300/70 to-transparent" />

              <p data-book-reveal className="mt-3 text-[12px] leading-[1.65] text-slate-700 sm:text-sm sm:leading-[1.75] lg:text-[15px]">
                Ngày 19/12/1946, hưởng ứng Lời kêu gọi Toàn quốc kháng chiến của Chủ tịch Hồ Chí Minh, quân và dân cả nước đã anh dũng đứng lên chiến đấu, bảo vệ nền độc lập dân tộc, mở đầu cuộc kháng chiến trường kỳ chống thực dân Pháp.
              </p>

              <p data-book-reveal className="mt-2.5 text-[12px] leading-[1.65] text-slate-700 sm:text-sm sm:leading-[1.75] lg:text-[15px]">
                80 năm đã trôi qua, tinh thần quyết chiến, quyết thắng, ý chí độc lập, tự chủ và sức mạnh đại đoàn kết toàn dân tộc vẫn còn nguyên giá trị, trở thành nguồn sức mạnh tinh thần quan trọng trong sự nghiệp xây dựng và bảo vệ Tổ quốc.
              </p>

              {!hasReachedEnd ? (
                <div className="mt-5 flex justify-center" aria-label="Tiếp tục lướt xuống để đọc toàn bộ nội dung">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-[#fff7df] px-4 py-2 text-[11px] font-bold text-red-800 shadow-sm sm:text-xs">
                    <span>Kéo xuống để đọc tiếp</span>
                    <span className="animate-bounce text-base leading-none" aria-hidden="true">↓</span>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex justify-center sm:mt-7" data-book-button>
                  <button
                    type="button"
                    onClick={dismiss}
                    className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-red-700 bg-gradient-to-r from-red-800 to-red-700 px-6 py-3 text-sm font-black text-white shadow-[0_10px_24px_rgba(153,27,27,0.25)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(153,27,27,0.32)] active:translate-y-0 sm:w-auto sm:min-h-12"
                    aria-label="Thả tim tri ân và mở trang chính"
                  >
                    <svg
                      className="h-5 w-5 fill-current text-amber-300 transition-transform group-hover:scale-125"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                    <span>Thả tim tri ân</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
