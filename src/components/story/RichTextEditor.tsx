import React, { useRef, useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Loader2
} from 'lucide-react';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import { isSupabaseConfigured, uploadImageToSupabaseStorage } from '@/lib/supabase';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Viết hoặc dán (Ctrl+V) nội dung câu chuyện kèm hình ảnh từ web/Word vào đây...'
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImg, setIsUploadingImg] = useState(false);

  // Đồng bộ giá trị ban đầu hoặc khi reset form
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const emitChange = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const exec = (command: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, val);
    emitChange();
  };

  const insertHtmlAtCursor = (html: string) => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const el = document.createElement('div');
      el.innerHTML = html;
      const frag = document.createDocumentFragment();
      let node: ChildNode | null;
      let lastNode: ChildNode | null = null;
      while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else if (editorRef.current) {
      editorRef.current.innerHTML += html;
    }
    emitChange();
  };

  const compressAndUploadImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = async () => {
          const maxDim = 1400;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/webp', 0.82);
            if (isCloudinaryConfigured()) {
              const cdnUrl = await uploadImageToCloudinary(dataUrl);
              if (cdnUrl) return resolve(cdnUrl);
            }
            if (isSupabaseConfigured()) {
              const supaUrl = await uploadImageToSupabaseStorage(dataUrl);
              if (supaUrl) return resolve(supaUrl);
            }
            resolve(dataUrl);
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    // 1. Nếu có file ảnh trực tiếp trong clipboard (ảnh chụp màn hình hoặc copy image)
    const items = clipboardData.items;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const f = items[i].getAsFile();
        if (f) imageFiles.push(f);
      }
    }

    const htmlData = clipboardData.getData('text/html');
    if (htmlData) {
      e.preventDefault();
      const cleanHtml = DOMPurify.sanitize(htmlData, {
        ALLOWED_TAGS: [
          'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'del',
          'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote',
          'a', 'img', 'figure', 'figcaption', 'div', 'span'
        ],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title', 'style', 'class']
      });
      insertHtmlAtCursor(cleanHtml);
      return;
    }

    if (imageFiles.length > 0) {
      e.preventDefault();
      setIsUploadingImg(true);
      try {
        for (const file of imageFiles) {
          const url = await compressAndUploadImage(file);
          insertHtmlAtCursor(
            `<figure class="my-4"><img src="${url}" alt="Ảnh tư liệu" class="rounded-2xl max-h-[480px] mx-auto shadow-sm border border-amber-200/80" /></figure><p><br/></p>`
          );
        }
      } finally {
        setIsUploadingImg(false);
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingImg(true);
    try {
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith('image/')) {
          const url = await compressAndUploadImage(files[i]);
          insertHtmlAtCursor(
            `<figure class="my-4"><img src="${url}" alt="Ảnh tư liệu" class="rounded-2xl max-h-[480px] mx-auto shadow-sm border border-amber-200/80" /></figure><p><br/></p>`
          );
        }
      }
    } finally {
      setIsUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Nhập đường dẫn liên kết (URL):', 'https://');
    if (url && url.trim() !== 'https://') {
      exec('createLink', url.trim());
    }
  };

  return (
    <div className="rounded-2xl border border-stone-300 bg-white overflow-hidden focus-within:border-red-700 focus-within:ring-2 focus-within:ring-red-100 transition-all shadow-2xs">
      {/* THANH CÔNG CỤ CHUẨN WORD */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-[#FAF6F0] border-b border-stone-200 text-stone-700">
        <button type="button" onClick={() => exec('undo')} title="Hoàn tác" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('redo')} title="Làm lại" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-stone-300 mx-1"></div>

        <button type="button" onClick={() => exec('formatBlock', 'H2')} title="Tiêu đề lớn (H2)" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Heading2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('formatBlock', 'H3')} title="Tiêu đề nhỏ (H3)" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Heading3 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-stone-300 mx-1"></div>

        <button type="button" onClick={() => exec('bold')} title="In đậm (Ctrl+B)" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('italic')} title="In nghiêng (Ctrl+I)" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('underline')} title="Gạch chân (Ctrl+U)" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Underline className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-stone-300 mx-1"></div>

        <button type="button" onClick={() => exec('insertUnorderedList')} title="Danh sách chấm" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('insertOrderedList')} title="Danh sách số" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <ListOrdered className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('formatBlock', 'BLOCKQUOTE')} title="Trích dẫn" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <Quote className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-stone-300 mx-1"></div>

        <button type="button" onClick={() => exec('justifyLeft')} title="Căn trái" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <AlignLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyCenter')} title="Căn giữa" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyRight')} title="Căn phải" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <AlignRight className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-stone-300 mx-1"></div>

        <button type="button" onClick={handleInsertLink} title="Chèn liên kết" className="p-2 rounded-lg hover:bg-white hover:text-red-800 transition-colors cursor-pointer">
          <LinkIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploadingImg}
          title="Chèn ảnh vào vị trí con trỏ"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {isUploadingImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
          <span>Chèn ảnh</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />
      </div>

      {/* VÙNG SOẠN THẢO RICH TEXT */}
      <div
        ref={editorRef}
        contentEditable
        onInput={emitChange}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        className="min-h-[300px] max-h-[600px] overflow-y-auto p-4 sm:p-5 text-stone-900 text-sm sm:text-base leading-relaxed font-serif outline-none prose prose-stone max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-stone-400 empty:before:italic"
      />
    </div>
  );
}
