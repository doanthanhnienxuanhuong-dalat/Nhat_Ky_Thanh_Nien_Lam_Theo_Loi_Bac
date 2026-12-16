import React, { useState } from 'react';
import { QrCode, X, Download } from 'lucide-react';

interface QRCodeBadgeProps {
  url?: string;
  title: string;
  compact?: boolean;
}

export default function QRCodeBadge({ url, title, compact = false }: QRCodeBadgeProps) {
  const [open, setOpen] = useState(false);

  const targetUrl =
    url || (typeof window !== 'undefined' ? window.location.href : 'https://cauchuyenlichsu.vn');
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
    targetUrl
  )}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
        }`}
        title="Hiển thị mã QR để quét tại Trạm ký ức"
      >
        <QrCode className="w-3.5 h-3.5 text-red-700" />
        <span>Mã QR</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-amber-200 max-w-xs w-full p-6 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-black uppercase tracking-wider text-red-800">
                Mã QR Trạm Ký Ức
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-amber-200/80 inline-block">
              <img
                src={qrSrc}
                alt={`Mã QR: ${title}`}
                className="w-44 h-44 mx-auto rounded-lg bg-white p-1"
              />
            </div>

            <p className="font-serif font-bold text-sm text-stone-900 line-clamp-2">
              {title}
            </p>
            <p className="text-[11px] text-stone-500">
              Quét mã để đọc ngay trên điện thoại tại bảng tin hoặc Trạm ký ức địa phương.
            </p>

            <a
              href={qrSrc}
              download={`qr-${title.slice(0, 20)}.png`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải ảnh mã QR</span>
            </a>
          </div>
        </div>
      )}
    </>
  );
}
