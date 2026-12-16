import React, { useState, useEffect } from 'react';
import { submitNewStory, type Story } from '@/lib/storage';
import {
  TDP_UNITS,
  SCHOOL_UNITS,
  TEACHER_UNITS,
  MILITARY_UNITS,
  BUSINESS_UNITS,
  CITIZEN_UNITS,
  getUnitBadge,
  type UnitType
} from '@/lib/units';
import { saveStoryToSupabase } from '@/lib/supabase';
import { withBase, resolveImageUrl } from '@/lib/utils';
import { renderStoryContent } from '@/lib/renderContent';
import DOMPurify from 'dompurify';
import ImageUploadBox from '@/components/story/ImageUploadBox';
import RichTextEditor from '@/components/story/RichTextEditor';
import SearchableSelect from '@/components/common/SearchableSelect';
import {
  Send,
  AlertCircle,
  User,
  Phone,
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  ShieldCheck,
  Eye,
  Edit3,
  Clock,
  FileText,
  Calendar,
  ChevronDown,
  Shield,
  Briefcase,
  Check
} from 'lucide-react';

const UNIT_GROUPS: Array<{
  id: Exclude<UnitType, 'other'>;
  label: string;
  selectLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}> = [
  { id: 'tdp', label: '37 Tổ Dân Phố', selectLabel: 'Chọn Tổ Dân Phố', icon: Building2, accentClass: 'text-red-700' },
  { id: 'school', label: 'Khối Trường Học', selectLabel: 'Chọn Trường Học', icon: GraduationCap, accentClass: 'text-blue-700' },
  { id: 'teacher', label: 'Chi đoàn Giáo viên', selectLabel: 'Chọn Chi đoàn Giáo viên', icon: BookOpen, accentClass: 'text-purple-700' },
  { id: 'military', label: 'Lực lượng Vũ trang', selectLabel: 'Chọn Đơn vị Vũ trang', icon: Shield, accentClass: 'text-orange-700' },
  { id: 'business', label: 'Cơ quan & Doanh nghiệp', selectLabel: 'Chọn Cơ quan / Doanh nghiệp', icon: Briefcase, accentClass: 'text-indigo-700' },
  { id: 'citizen', label: 'Nhân dân & Khác', selectLabel: 'Chọn Nhóm Nhân chứng / Người dân', icon: Users, accentClass: 'text-emerald-700' }
];

const PERIOD_OPTIONS = [
  { id: '1989-nay', label: '1989 - Nay: Thời kỳ Đổi mới & Xây dựng quê hương' },
  { id: '1975-1988', label: '1975 - 1988: Bảo vệ Biên giới & Biển đảo' },
  { id: '1955-1975', label: '1955 - 1975: Kháng chiến chống Mỹ cứu nước' },
  { id: '1945-1954', label: '1945 - 1954: Kháng chiến chống thực dân Pháp' },
  { id: '1945-truoc', label: 'Trước 1945: Thời kỳ dựng Đảng, lập Đội' }
];

const CATEGORY_MAP: Record<string, string> = {
  'hoc-tap-bac': 'Học tập & Làm theo lời Bác',
  'dia-chi-do': 'Địa chỉ Đỏ & Di tích Đà Lạt',
  'phong-trao-doan': 'Tuổi trẻ Phường Xuân Hương',
  'thanh-nien-xung-phong': 'Thanh niên xung phong & Tiên phong',
  'tinh-nguyen': 'Những lá thư thời hoa lửa',
  'bien-dao': 'Bảo vệ chủ quyền Biển đảo',
};

export default function StorySubmitForm() {
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  // 1. Người gửi & Đơn vị
  const [contributorName, setContributorName] = useState('');
  const [contributorPhone, setContributorPhone] = useState('');
  const [contributorRole, setContributorRole] = useState('Đoàn viên thanh niên');
  const [unitGroup, setUnitGroup] = useState<Exclude<UnitType, 'other'>>('tdp');
  const [selectedUnit, setSelectedUnit] = useState<string>(TDP_UNITS[0]);
  const [customUnit, setCustomUnit] = useState('');

  // 2. Nội dung câu chuyện
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('hoc-tap-bac');
  const [period, setPeriod] = useState('1989-nay');
  const [narrator, setNarrator] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [images, setImages] = useState<string[]>(['/images/thoi-hoa-lua-hero.jpg']);
  const [committed, setCommitted] = useState(true);

  // 3. Phản hồi gửi bài
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdStory, setCreatedStory] = useState<Story | null>(null);

  const getUnitsForGroup = () => {
    switch (unitGroup) {
      case 'tdp': return TDP_UNITS;
      case 'school': return SCHOOL_UNITS;
      case 'teacher': return TEACHER_UNITS;
      case 'military': return MILITARY_UNITS;
      case 'business': return BUSINESS_UNITS;
      case 'citizen': return CITIZEN_UNITS;
    }
  };

  useEffect(() => {
    setSelectedUnit(getUnitsForGroup()[0]);
  }, [unitGroup]);

  const fullText = `${title} ${summary} ${body}`;
  const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).filter(Boolean).length : 0;
  const estimatedReadTime = Math.max(1, Math.ceil(wordCount / 180));

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const getFinalUnitName = () => {
    if (selectedUnit.toLowerCase().includes('khác') && customUnit.trim()) {
      return customUnit.trim();
    }
    return selectedUnit;
  };

  const validateForm = () => {
    if (!contributorName.trim()) {
      showToast('Vui lòng nhập Họ và tên người gửi.');
      return false;
    }
    if (!contributorPhone.trim()) {
      showToast('Vui lòng nhập Số điện thoại hoặc Zalo để Ban Biên tập liên hệ khi cần.');
      return false;
    }
    if (!title.trim()) {
      showToast('Vui lòng nhập Tiêu đề câu chuyện.');
      return false;
    }
    if (!summary.trim() && !body.trim()) {
      showToast('Vui lòng nhập nội dung câu chuyện.');
      return false;
    }
    if (!committed) {
      showToast('Vui lòng xác nhận tính trung thực của tư liệu trước khi gửi.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;

    if (typeof window !== 'undefined') {
      const lastSubmit = Number(localStorage.getItem('dtn_last_submit_at') || '0');
      const elapsed = Date.now() - lastSubmit;
      if (lastSubmit > 0 && elapsed < 25000) {
        const waitSec = Math.ceil((25000 - elapsed) / 1000);
        showToast(`Vui lòng đợi ${waitSec} giây trước khi gửi bài tiếp theo.`);
        return;
      }
    }

    setIsSubmitting(true);
    const finalUnit = getFinalUnitName();

    const newStoryData = {
      title: title.trim(),
      narrator_name: narrator.trim() || contributorName.trim(),
      contributor_name: contributorName.trim(),
      contributor_phone: contributorPhone.trim(),
      contributor_role: contributorRole,
      unit_type: unitGroup,
      contributor_unit: finalUnit,
      to_dan_pho: unitGroup === 'tdp' ? finalUnit : `${finalUnit} — P. Xuân Hương`,
      summary: summary.trim() || title.trim(),
      body: body.trim() || summary.trim(),
      category_id: category,
      category_name: CATEGORY_MAP[category] || 'Học tập & Làm theo lời Bác',
      province_code: 'LD',
      province_name: 'Phường Xuân Hương — Đà Lạt',
      period,
      cover_url: images[0] || '/images/thoi-hoa-lua-hero.jpg',
      images
    };

    try {
      const saved = submitNewStory(newStoryData, 'pending');
      await saveStoryToSupabase(saved);

      if (typeof window !== 'undefined') {
        localStorage.setItem('dtn_last_submit_at', String(Date.now()));
      }

      setIsSubmitting(false);
      setCreatedStory(saved);
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Error submitting story:', err);
      setIsSubmitting(false);
      showToast('Có lỗi xảy ra khi gửi bài. Vui lòng thử lại.');
    }
  };

  const finalUnitName = getFinalUnitName();
  const unitBadge = getUnitBadge(finalUnitName);
  const currentGroupMeta = UNIT_GROUPS.find((g) => g.id === unitGroup)!;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">

      {/* Toast thông báo gọn gàng */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-stone-700 text-xs sm:text-sm font-medium flex items-center gap-2.5 max-w-sm">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Thanh điều khiển Soạn thảo / Xem trước + Tiến trình 2 bước */}
      <div className="bg-gradient-to-r from-[#FAF6F0] via-white to-[#FAF6F0] rounded-3xl p-4 sm:p-5 border border-amber-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-stone-100 rounded-2xl border border-stone-200/80">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'edit'
                ? 'bg-white text-red-900 shadow-xs ring-1 ring-amber-300/70'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Edit3 className="w-4 h-4 text-red-700" />
            <span>Soạn bài viết</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-red-800 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Xem trước</span>
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-stone-600">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-800 border border-red-200">
            <span className="w-4 h-4 rounded-full bg-red-800 text-white text-[10px] font-black flex items-center justify-center">1</span>
            <span>Người gửi</span>
          </span>
          <span className="text-stone-300">→</span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
            <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-black flex items-center justify-center">2</span>
            <span>Nội dung & Ảnh</span>
          </span>
          <span className="text-stone-300">→</span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Check className="w-3.5 h-3.5" />
            <span>Gửi duyệt</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-stone-500 font-medium">
          <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-stone-200">
            <FileText className="w-3.5 h-3.5 text-red-700" />
            <span><strong className="text-stone-900">{wordCount}</strong> từ</span>
          </span>
          <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-stone-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>~<strong className="text-stone-900">{estimatedReadTime}</strong> phút</span>
          </span>
        </div>
      </div>

      {/* ================= CHẾ ĐỘ XEM TRƯỚC ================= */}
      {activeTab === 'preview' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 text-xs sm:text-sm text-amber-950">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0" />
              <span>Bản xem trước bài viết sau khi Ban Biên tập phê duyệt.</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className="text-xs sm:text-sm font-bold text-red-800 hover:underline shrink-0 cursor-pointer"
            >
              Quay lại chỉnh sửa
            </button>
          </div>

          <article className="bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-sm">
            {images.length > 0 && (
              <div className="relative aspect-[21/9] bg-stone-100 overflow-hidden">
                <img
                  src={resolveImageUrl(images[0])}
                  alt={title || 'Hình ảnh minh họa'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="px-3 py-1 rounded-full bg-red-800 text-white text-[11px] font-bold">
                      {CATEGORY_MAP[category]}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${unitBadge.colorClass}`}>
                      {unitBadge.text}
                    </span>
                  </div>
                  <h2 className="font-serif font-bold text-xl sm:text-2xl lg:text-3xl text-white leading-tight">
                    {title || 'Chưa nhập tiêu đề bài viết'}
                  </h2>
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200 text-xs sm:text-sm text-stone-600">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-50 border border-red-200 text-red-800 flex items-center justify-center font-serif font-bold text-base">
                    {(contributorName || 'N')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="font-bold text-stone-900">
                      {contributorName || 'Người gửi bài viết'}
                    </div>
                    <div className="text-stone-500 text-xs">
                      {contributorRole} • <span className="text-red-800 font-semibold">{finalUnitName}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-stone-500 text-xs">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Hôm nay
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {estimatedReadTime} phút đọc
                  </span>
                </div>
              </div>

              {summary && (
                <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 border-l-4 border-amber-500 font-serif italic text-stone-700 text-sm sm:text-base leading-relaxed">
                  “{summary}”
                </div>
              )}

              <div className="prose prose-stone max-w-none text-stone-800 text-sm sm:text-base leading-relaxed font-serif">
                {body && body.replace(/<[^>]*>/g, '').trim() ? (
                  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(renderStoryContent(body)) }} />
                ) : (
                  <p className="text-stone-400 italic">
                    Chưa có nội dung chi tiết. Hãy chuyển sang tab "Soạn bài viết" để nhập nội dung.
                  </p>
                )}
              </div>

              {images.length > 1 && (
                <div className="pt-5 border-t border-stone-200 space-y-3">
                  <h4 className="font-serif font-bold text-stone-900 text-sm">
                    Hình ảnh tư liệu đính kèm ({images.length} ảnh)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {images.map((img, idx) => (
                      <div key={idx} className="aspect-[4/3] rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
                        <img src={resolveImageUrl(img)} alt={`Ảnh tư liệu ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {narrator && (
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-800">
                  <strong>Nhân chứng / Người kể lại:</strong> {narrator}
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className="px-6 py-3 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs sm:text-sm font-bold hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Quay lại chỉnh sửa
              </button>

              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="px-7 py-3 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Đang gửi bài...' : 'Gửi bài cho Ban Biên tập'}</span>
              </button>
            </div>
          </article>
        </div>
      )}

      {/* ================= CHẾ ĐỘ SOẠN BÀI (2 CỘT HIỆN ĐẠI) ================= */}
      {activeTab === 'edit' && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">

          {/* PHẦN 1: THÔNG TIN NGƯỜI GỬI & ĐƠN VỊ */}
          <section className="bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-2xs space-y-6">
            <div className="pb-4 border-b border-stone-100">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-stone-900">
                1. Thông tin người gửi & đơn vị
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                Không cần đăng nhập — chỉ cần điền tên, số điện thoại liên hệ và chọn đơn vị của bạn.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Họ và tên <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Nguyễn Văn An"
                    value={contributorName}
                    onChange={(e) => setContributorName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Số điện thoại / Zalo <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="Số để Ban Biên tập liên hệ xác minh"
                    value={contributorPhone}
                    onChange={(e) => setContributorPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Vai trò */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  Vai trò của bạn
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Đoàn viên thanh niên',
                    'Học sinh / Sinh viên',
                    'Giáo viên / Tổng phụ trách',
                    'Cựu chiến binh / Nhân chứng',
                    'Người dân địa phương',
                    'Khác'
                  ].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setContributorRole(role)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                        contributorRole === role
                          ? 'bg-red-800 border-red-800 text-white'
                          : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chọn 1 trong 6 Khối đơn vị */}
              <div className="sm:col-span-2 pt-3 border-t border-stone-100 space-y-3">
                <label className="block text-xs font-bold text-stone-700">
                  Khối đơn vị đóng góp <span className="text-red-600">*</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {UNIT_GROUPS.map((group) => {
                    const Icon = group.icon;
                    const isSelected = unitGroup === group.id;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => setUnitGroup(group.id)}
                        className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[44px] ${
                          isSelected
                            ? 'bg-red-50/70 border-red-700 text-stone-900 shadow-2xs'
                            : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-white hover:border-stone-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${group.accentClass}`} />
                          <span className="truncate">{group.label}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-red-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Chọn đơn vị chi tiết (có tìm kiếm nhanh) */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {currentGroupMeta.selectLabel}
                  </label>
                  <SearchableSelect
                    value={selectedUnit}
                    onChange={(val) => setSelectedUnit(val)}
                    searchPlaceholder="Gõ tên Tổ dân phố, trường học, chi đoàn để lọc nhanh..."
                    options={getUnitsForGroup().map((u, idx) => ({
                      value: u,
                      label: unitGroup === 'tdp' ? `TDP ${(idx + 1).toString().padStart(2, '0')}: ${u}` : u
                    }))}
                  />
                </div>

                {selectedUnit.toLowerCase().includes('khác') && (
                  <div>
                    <input
                      type="text"
                      required
                      placeholder="Nhập tên trường học hoặc đơn vị cụ thể của bạn..."
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-amber-400 bg-amber-50/40 text-stone-900 text-sm focus:border-red-700 outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* PHẦN 2: NỘI DUNG CÂU CHUYỆN & HÌNH ẢNH */}
          <section className="bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-2xs space-y-6">
            <div className="pb-4 border-b border-stone-100">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-stone-900">
                2. Nội dung câu chuyện & tư liệu
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                Kể lại hồi ức, mẩu chuyện làm theo lời Bác, cảm nhận về di tích lịch sử hoặc tấm gương đẹp.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Tiêu đề bài viết <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Chuyến về nguồn thăm Nhà lao Thiếu nhi Đà Lạt..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm sm:text-base font-serif font-bold focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Chuyên mục chủ đề
                  </label>
                  <div className="relative">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full appearance-none pl-4 pr-10 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm font-medium focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none cursor-pointer"
                    >
                      {Object.entries(CATEGORY_MAP).map(([id, label]) => (
                        <option key={id} value={id}>{label}</option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-stone-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Giai đoạn lịch sử
                  </label>
                  <div className="relative">
                    <select
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      className="w-full appearance-none pl-4 pr-10 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm font-medium focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none cursor-pointer"
                    >
                      {PERIOD_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-stone-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Nhân chứng / Người kể lại (nếu có)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Bác Lê Văn Triết (Cựu chiến binh) hoặc bỏ trống nếu chính bạn kể"
                  value={narrator}
                  onChange={(e) => setNarrator(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Tóm tắt ngắn (tuỳ chọn)
                </label>
                <textarea
                  rows={2}
                  placeholder="Tóm tắt 1-2 câu giới thiệu nội dung câu chuyện..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:border-red-700 focus:ring-2 focus:ring-red-100 outline-none transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-stone-700">
                    Nội dung chi tiết câu chuyện <span className="text-red-600">*</span>
                  </label>
                  <span className="text-xs text-stone-500">
                    {body.trim() ? `${body.trim().split(/\s+/).filter(Boolean).length} từ` : '0 từ'}
                  </span>
                </div>
                <RichTextEditor
                  value={body}
                  onChange={(html) => setBody(html)}
                  placeholder="Viết hoặc bôi đen copy cả nội dung + hình ảnh từ web/Word rồi dán (Ctrl+V) trực tiếp vào đây..."
                />
              </div>

              {/* Hình ảnh minh họa */}
              <div className="pt-3 border-t border-stone-100 space-y-2.5">
                <label className="block text-xs font-bold text-stone-700">
                  Hình ảnh tư liệu minh họa (tối đa 8 ảnh)
                </label>
                <ImageUploadBox
                  images={images}
                  onChange={(imgs) => setImages(imgs)}
                  maxImages={8}
                />
              </div>
            </div>

            {/* Cam kết & Nút gửi bài */}
            <div className="pt-5 border-t border-stone-200 space-y-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={committed}
                  onChange={(e) => setCommitted(e.target.checked)}
                  className="w-4 h-4 mt-1 rounded text-red-800 border-stone-300 focus:ring-red-700 shrink-0"
                />
                <span className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  Tôi cam đoan thông tin và hình ảnh là trung thực; bài viết sẽ được Ban Biên tập kiểm duyệt trước khi xuất bản công khai.
                </span>
              </label>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className="px-6 py-3.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-stone-600" />
                  <span>Xem trước bài viết</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-8 py-3.5 rounded-xl font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    isSubmitting
                      ? 'bg-stone-400 text-white cursor-not-allowed'
                      : 'bg-red-800 hover:bg-red-900 text-white'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Đang gửi bài viết...' : 'Gửi bài viết ngay'}</span>
                </button>
              </div>
            </div>
          </section>
          </div>

          {/* CỘT PHẢI: TÓM TẮT & HƯỚNG DẪN VIẾT BÀI (STICKY) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-gradient-to-br from-red-900 via-red-800 to-red-950 text-white rounded-3xl p-6 shadow-lg border border-amber-400/30 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center font-black">★</span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Sổ tay biên tập</div>
                  <h3 className="font-serif font-bold text-base text-white">Gợi ý viết bài hay</h3>
                </div>
              </div>
              <ul className="space-y-2.5 text-xs text-amber-50/90 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>Nêu rõ tên nhân chứng, địa danh (Tổ dân phố, trường học, di tích tại Đà Lạt) và mốc thời gian.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>Kèm ít nhất 1–3 hình ảnh tư liệu hoặc ảnh hoạt động thực tế để bài viết sinh động.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>Có thể bấm <strong>Ctrl + V</strong> để dán ảnh trực tiếp vào khung tải ảnh.</span>
                </li>
              </ul>
            </div>

            <div className="bg-[#FAF6F0] rounded-3xl p-5 border border-amber-200/80 space-y-3 text-xs">
              <div className="font-serif font-bold text-stone-900 text-sm">Thông tin bài đang soạn</div>
              <div className="space-y-2 text-stone-600">
                <div className="flex justify-between gap-2">
                  <span>Đơn vị:</span>
                  <span className="font-bold text-red-800 text-right truncate max-w-[180px]">{finalUnitName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Chuyên mục:</span>
                  <span className="font-semibold text-stone-800 text-right">{CATEGORY_MAP[category]}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Số ảnh đính kèm:</span>
                  <span className="font-bold text-stone-900">{images.length} / 8 ảnh</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Độ dài:</span>
                  <span className="font-bold text-stone-900">{wordCount} từ (~{estimatedReadTime} phút)</span>
                </div>
              </div>
            </div>
          </aside>

        </form>
      )}

      {/* ================= MODAL THÔNG BÁO GỬI THÀNH CÔNG ================= */}
      {showSuccessModal && createdStory && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-stone-200 max-w-lg w-full p-6 sm:p-8 shadow-2xl text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                Đã tiếp nhận — Chờ Ban Biên tập duyệt
              </span>
              <h3 className="font-serif font-bold text-xl text-stone-900 mt-3 leading-snug">
                {createdStory.title}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 mt-2">
                Đơn vị: <strong className="text-red-800">{createdStory.contributor_unit}</strong> • Người gửi: <strong>{createdStory.contributor_name}</strong>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-600 text-left space-y-1.5">
              <div className="flex justify-between gap-2">
                <span>Mã tiếp nhận:</span>
                <span className="font-mono font-bold text-stone-900">{createdStory.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Trạng thái:</span>
                <span className="font-bold text-amber-700">Đang chờ phê duyệt</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Hiển thị công khai:</span>
                <span className="text-stone-500">Ngay sau khi được duyệt</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  setTitle('');
                  setSummary('');
                  setBody('');
                  setActiveTab('edit');
                }}
                className="flex-1 py-3 rounded-xl border border-stone-300 text-stone-700 text-xs sm:text-sm font-bold hover:bg-stone-50 cursor-pointer"
              >
                Gửi bài viết khác
              </button>
              <a
                href={withBase('/thu-vien')}
                className="flex-1 py-3 rounded-xl bg-red-800 text-white text-xs sm:text-sm font-bold hover:bg-red-900 text-center"
              >
                Về Thư viện bài viết
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
