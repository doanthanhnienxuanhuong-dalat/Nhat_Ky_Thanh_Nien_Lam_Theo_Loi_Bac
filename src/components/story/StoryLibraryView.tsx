import React, { useState, useMemo, useEffect } from 'react';
import { getAllStories, getFavoriteStoryIds, syncStoriesFromSupabase, type Story } from '@/lib/storage';
import { withBase, resolveImageUrl } from '@/lib/utils';
import { getUnitBadge } from '@/lib/units';
import {
  Search,
  BookOpen,
  Check,
  BookMarked,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  X
} from 'lucide-react';

function removeTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

const UNIT_OPTIONS = [
  { id: 'all', label: 'Tất cả các khối đơn vị' },
  { id: 'tdp', label: 'Khối 37 Tổ Dân Phố' },
  { id: 'school', label: 'Khối Trường Học tại P. Xuân Hương' },
  { id: 'teacher', label: 'Khối Chi đoàn Giáo viên' },
  { id: 'military', label: 'Khối Lực lượng Vũ trang' },
  { id: 'business', label: 'Khối Cơ quan & Doanh nghiệp' },
  { id: 'citizen', label: 'Khối Người Dân & Nhân Chứng' }
];

export default function StoryLibraryView() {
  const [keyword, setKeyword] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [selectedProvince, setSelectedProvince] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedUnitName, setSelectedUnitName] = useState('');
  const [selectedUnitType, setSelectedUnitType] = useState<'all' | 'tdp' | 'school' | 'teacher' | 'military' | 'business' | 'citizen'>('all');
  const [stories, setStories] = useState<Story[]>([]);
  const [filterFavOnly, setFilterFavOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const ITEMS_PER_PAGE = 9;

  const loadData = () => {
    setStories(getAllStories().filter((s) => s.status === 'approved'));
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('fav') === 'true') setFilterFavOnly(true);
      const catParam = urlParams.get('cat');
      if (catParam) setSelectedCat(catParam);
      const provinceParam = urlParams.get('province');
      if (provinceParam) setSelectedProvince(provinceParam);
      const yearParam = urlParams.get('year');
      if (yearParam) setSelectedYear(yearParam);
      const periodParam = urlParams.get('period');
      if (periodParam) setSelectedPeriod(periodParam);
      const unitParam = urlParams.get('unit');
      if (unitParam) setSelectedUnitName(unitParam);
      const qParam = urlParams.get('q');
      if (qParam) setKeyword(qParam);
    }

    window.addEventListener('stories-changed', loadData);
    syncStoriesFromSupabase().then(loadData).catch(() => {});
    return () => window.removeEventListener('stories-changed', loadData);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, selectedCat, selectedProvince, selectedYear, selectedPeriod, selectedUnitName, selectedUnitType, filterFavOnly]);

  const categoryOptions = useMemo(() => {
    const categories = new Map<string, string>();
    for (const story of stories) {
      if (story.category_id && story.category_name) {
        categories.set(story.category_id, story.category_name);
      }
    }
    return [
      { id: 'all', label: 'Tất cả chuyên mục' },
      ...Array.from(categories, ([id, label]) => ({ id, label }))
        .sort((a, b) => a.label.localeCompare(b.label, 'vi'))
    ];
  }, [stories]);

  const provinceOptions = useMemo(
    () => Array.from(new Set(stories.map((story) => story.province_name.trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, 'vi')),
    [stories]
  );

  const yearOptions = useMemo(
    () => Array.from(new Set(stories
      .map((story) => story.event_year)
      .filter((year): year is number => typeof year === 'number' && Number.isFinite(year))))
      .sort((a, b) => b - a),
    [stories]
  );

  const filteredStories = useMemo(() => {
    const cleanKey = removeTones(keyword.trim());
    const cleanUnitParam = removeTones(selectedUnitName.trim());
    const cleanProvince = removeTones(selectedProvince);
    const favIds = filterFavOnly ? getFavoriteStoryIds() : [];

    return stories.filter((s) => {
      if (filterFavOnly && !favIds.includes(s.id)) return false;
      if (selectedCat !== 'all' && s.category_id !== selectedCat) return false;
      if (selectedProvince !== 'all' && removeTones(s.province_name) !== cleanProvince) return false;
      if (selectedYear !== 'all' && String(s.event_year ?? '') !== selectedYear) return false;
      if (selectedPeriod !== 'all' && s.period !== selectedPeriod) return false;
      if (cleanUnitParam) {
        const u = removeTones(s.contributor_unit || s.to_dan_pho || '');
        if (!u.includes(cleanUnitParam)) return false;
      }
      if (selectedUnitType !== 'all') {
        const unitBadge = getUnitBadge(s.contributor_unit || s.to_dan_pho);
        if (s.unit_type && s.unit_type === selectedUnitType) {
          // khớp chính xác
        } else if (unitBadge.type !== selectedUnitType) {
          return false;
        }
      }
      if (cleanKey) {
        const searchableFields = [
          s.title,
          s.narrator_name,
          s.contributor_unit || s.to_dan_pho || '',
          s.summary,
          s.category_name,
          s.province_name,
          String(s.event_year ?? '')
        ];
        return searchableFields.some((field) => removeTones(field).includes(cleanKey));
      }
      return true;
    });
  }, [stories, keyword, selectedCat, selectedProvince, selectedYear, selectedPeriod, selectedUnitName, selectedUnitType, filterFavOnly]);

  const resetFilters = () => {
    setSelectedCat('all');
    setSelectedProvince('all');
    setSelectedYear('all');
    setSelectedPeriod('all');
    setSelectedUnitName('');
    setSelectedUnitType('all');
    setKeyword('');
    setFilterFavOnly(false);
  };

  const hasActiveFilter = selectedCat !== 'all' || selectedProvince !== 'all' || selectedYear !== 'all' || selectedPeriod !== 'all' || selectedUnitName.trim() !== '' || selectedUnitType !== 'all' || keyword.trim() !== '' || filterFavOnly;

  const totalPages = Math.max(1, Math.ceil(filteredStories.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedStories = filteredStories.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 260, behavior: 'smooth' });
    }
  };

  // Tạo danh sách trang thông minh (tối đa ~7 nút)
  const getPageNumbers = (): Array<number | '...'> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | '...'> = [1];
    if (safePage > 3) pages.push('...');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="max-w-7xl mx-auto pb-16">
      {/* Nút mở bộ lọc trên Mobile */}
      <div className="lg:hidden mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-red-800 to-red-900 text-white text-xs font-bold shadow-md cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-amber-300" />
          <span>Bộ lọc & Tìm kiếm</span>
          {hasActiveFilter && <span className="w-2 h-2 rounded-full bg-amber-400"></span>}
        </button>
        <span className="text-xs text-stone-500 font-semibold">
          {filteredStories.length} câu chuyện
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">

        {/* Backdrop Drawer trên Mobile */}
        {mobileFilterOpen && (
          <div
            className="fixed inset-0 z-40 bg-stone-950/60 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileFilterOpen(false)}
          />
        )}

        {/* CỘT TRÁI: BỘ LỌC BÀI VIẾT (DRAWER TRÊN MOBILE, STICKY TRÊN DESKTOP) */}
        <aside
          className={`${
            mobileFilterOpen
              ? 'fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] overflow-y-auto rounded-none rounded-r-3xl'
              : 'hidden lg:block lg:col-span-3 lg:sticky lg:top-24 rounded-3xl'
          } bg-gradient-to-b from-[#FAF6F0] to-white p-5 border border-amber-200/90 shadow-sm space-y-5`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-amber-200/70">
            <h2 className="font-serif font-black text-base text-stone-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-700" />
              <span>Bộ lọc bài viết</span>
            </h2>
            <div className="flex items-center gap-2">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[11px] font-bold text-red-700 hover:text-red-900 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Đặt lại</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="lg:hidden p-1.5 rounded-full bg-stone-100 text-stone-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tìm kiếm nhanh */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tiêu đề, nhân chứng, địa phương, năm..."
              className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 text-xs font-medium focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100 transition-all"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Lọc theo Chuyên mục */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-black uppercase tracking-wider text-stone-500 px-1">
              Chuyên mục chủ đề
            </div>
            <div className="space-y-1">
              {categoryOptions.map((cat) => {
                const isSelected = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCat(cat.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                      isSelected
                        ? 'bg-red-800 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-amber-50 hover:text-red-900'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-300' : 'text-stone-400'}`} />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-amber-200/60">
            <label htmlFor="story-province-filter" className="block text-[11px] font-black uppercase tracking-wider text-stone-500 px-1">
              Địa phương
            </label>
            <select
              id="story-province-filter"
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-semibold text-stone-800"
            >
              <option value="all">Tất cả địa phương</option>
              {provinceOptions.map((province) => (
                <option key={province} value={province}>{province}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-amber-200/60">
            <label htmlFor="story-year-filter" className="block text-[11px] font-black uppercase tracking-wider text-stone-500 px-1">
              Năm sự kiện
            </label>
            <select
              id="story-year-filter"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-semibold text-stone-800"
            >
              <option value="all">Tất cả năm</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          {/* Lọc theo Khối đơn vị */}
          <div className="space-y-1.5 pt-2 border-t border-amber-200/60">
            <div className="text-[11px] font-black uppercase tracking-wider text-stone-500 px-1">
              Khối đơn vị đóng góp
            </div>
            <select
              value={selectedUnitType}
              onChange={(e) => setSelectedUnitType(e.target.value as any)}
              className="w-full px-3 py-2.5 text-xs font-semibold text-stone-800"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u.id} value={u.id}>{u.label}</option>
              ))}
            </select>
          </div>

          {/* Lọc theo Giai đoạn lịch sử */}
          <div className="space-y-1.5 pt-2 border-t border-amber-200/60">
            <div className="text-[11px] font-black uppercase tracking-wider text-stone-500 px-1">
              Giai đoạn lịch sử
            </div>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-semibold text-stone-800"
            >
              <option value="all">Tất cả giai đoạn</option>
              <option value="1945-truoc">Trước 1945: Dựng Đảng, lập Đội</option>
              <option value="1945-1954">1945 - 1954: Kháng chiến chống Pháp</option>
              <option value="1955-1975">1955 - 1975: Kháng chiến chống Mỹ</option>
              <option value="1975-1988">1975 - 1988: Biên giới & Biển đảo</option>
              <option value="1989-nay">1989 - Nay: Đổi mới & Hội nhập</option>
            </select>
          </div>

          {/* Bài viết đã lưu */}
          <div className="pt-2 border-t border-amber-200/60">
            <button
              type="button"
              onClick={() => setFilterFavOnly(!filterFavOnly)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                filterFavOnly
                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-amber-50/50'
              }`}
            >
              <span className="flex items-center gap-2">
                <BookMarked className={`w-4 h-4 ${filterFavOnly ? 'text-red-700' : 'text-stone-400'}`} />
                <span>Chỉ xem bài đã lưu</span>
              </span>
              {filterFavOnly && <Check className="w-3.5 h-3.5 text-red-700" />}
            </button>
          </div>
        </aside>

        {/* CỘT PHẢI: DANH SÁCH BÀI VIẾT & PHÂN TRANG */}
        <div className="lg:col-span-9 space-y-6">
          <div className="bg-white rounded-2xl px-5 py-3.5 border border-stone-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-stone-600">
              Hiển thị <strong className="text-stone-900">{filteredStories.length === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + ITEMS_PER_PAGE, filteredStories.length)}</strong> trong tổng số <strong className="text-red-800">{filteredStories.length}</strong> câu chuyện
            </div>
            <div className="text-stone-500 font-medium">
              Trang <strong className="text-stone-900">{safePage}</strong> / {totalPages}
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-3xl overflow-hidden border border-stone-200 animate-pulse">
                  <div className="aspect-[16/10] bg-stone-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-1/3 bg-stone-200 rounded" />
                    <div className="h-5 w-5/6 bg-stone-200 rounded" />
                    <div className="h-3 w-full bg-stone-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredStories.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-stone-200/90 p-8 shadow-xs">
              <BookOpen className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <h3 className="font-serif font-bold text-stone-800 text-lg mb-1">
                Không tìm thấy câu chuyện phù hợp
              </h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto mb-5 leading-relaxed">
                Hãy thử tìm bằng từ khóa khác hoặc bấm nút đặt lại bộ lọc để đọc toàn bộ kho câu chuyện lịch sử.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 bg-red-800 hover:bg-red-900 text-white font-bold text-xs rounded-full shadow-md transition-all cursor-pointer"
              >
                Xem tất cả câu chuyện
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginatedStories.map((story) => {
                  const badge = getUnitBadge(story.contributor_unit || story.to_dan_pho);
                  return (
                    <article
                      key={story.id}
                      className="animate-fade-in-up bg-white rounded-3xl overflow-hidden border border-stone-200/90 hover:border-amber-300 hover:shadow-xl transition-all duration-300 flex flex-col group hover:-translate-y-1.5"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                        <img
                          src={resolveImageUrl(story.cover_url)}
                          alt={story.title}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = resolveImageUrl('/images/thoi-hoa-lua/featured.jpg');
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent pointer-events-none"></div>

                        <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shadow-sm ${badge.colorClass}`}>
                            {badge.text}
                          </span>
                        </div>

                        <div className="absolute bottom-2.5 right-3 text-[10px] font-bold text-amber-100 bg-black/70 px-2.5 py-0.5 rounded-md">
                          {story.category_name || 'Học tập lời Bác'}
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="text-[11px] font-semibold text-stone-500 mb-1 truncate">
                            {story.contributor_unit || story.to_dan_pho || 'Phường Xuân Hương — Đà Lạt'}
                          </div>

                          <h3 className="font-serif font-black text-stone-900 text-base leading-snug group-hover:text-red-700 transition-colors line-clamp-2">
                            <a href={withBase(`/truyen/chi-tiet?slug=${story.slug}`)}>
                              {story.title}
                            </a>
                          </h3>

                          <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed mt-2 font-normal">
                            {story.summary}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3 text-xs">
                          <div className="truncate">
                            <span className="text-stone-400 text-[10px] block">Người kể / Nhân chứng</span>
                            <span className="font-semibold text-stone-800 truncate block">
                              {story.narrator_name || story.contributor_name || 'Đoàn viên thanh niên'}
                            </span>
                          </div>

                          <a
                            href={withBase(`/truyen/chi-tiet?slug=${story.slug}`)}
                            className="shrink-0 px-3.5 py-1.5 rounded-full bg-stone-100 hover:bg-red-800 hover:text-white text-stone-700 font-bold text-xs transition-colors shadow-2xs"
                          >
                            Đọc tiếp →
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => handlePageChange(safePage - 1)}
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 text-xs font-bold text-stone-700 cursor-pointer"
                  >
                    ← Trước
                  </button>

                  {getPageNumbers().map((p, idx) =>
                    p === '...' ? (
                      <span key={`dots-${idx}`} className="px-2 text-xs text-stone-400 font-bold">
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePageChange(p)}
                        className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          p === safePage
                            ? 'bg-red-800 text-white shadow-sm'
                            : 'bg-white border border-stone-200 text-stone-700 hover:bg-amber-50'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => handlePageChange(safePage + 1)}
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-40 text-xs font-bold text-stone-700 cursor-pointer"
                  >
                    Sau →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
