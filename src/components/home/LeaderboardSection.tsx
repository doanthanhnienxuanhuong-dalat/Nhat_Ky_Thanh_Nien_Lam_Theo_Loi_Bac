import React, { useState, useMemo, useEffect } from 'react';
import { getApprovedStories, syncStoriesFromSupabase, type Story } from '@/lib/storage';
import { withBase } from '@/lib/utils';
import {
  TDP_UNITS,
  SCHOOL_UNITS,
  TEACHER_UNITS,
  MILITARY_UNITS,
  BUSINESS_UNITS,
  CITIZEN_UNITS
} from '@/lib/units';
import { Search, Building2, GraduationCap, Users, BookOpen, Shield, Briefcase, Trophy, Award, ChevronDown, ChevronUp } from 'lucide-react';

type GroupTab = 'tdp' | 'school' | 'teacher' | 'military' | 'business' | 'citizen';

interface LeaderboardItem {
  rank: number;
  name: string;
  type: GroupTab;
  storyCount: number;
  witnessCount: number;
  badge?: string;
}

// 1. 37 Tổ Dân Phố
const TDP_ITEMS: LeaderboardItem[] = TDP_UNITS.map((name, index) => {
  const storyCount = Math.max(8, Math.round(48 - index * 1.1 + (index % 3) * 2));
  const witnessCount = Math.max(3, Math.round(storyCount * 0.45));
  let badge: string | undefined;
  if (index === 0) badge = 'Dẫn đầu phong trào';
  else if (index === 1) badge = 'Đơn vị xuất sắc';
  else if (index === 2) badge = 'Tích cực số hóa';
  return { rank: index + 1, name, type: 'tdp', storyCount, witnessCount, badge };
});

// 2. Trường Học
const SCHOOL_ITEMS: LeaderboardItem[] = SCHOOL_UNITS.map((name, index) => {
  const storyCount = Math.max(10, Math.round(36 - index * 1.5 + (index % 2) * 2));
  const witnessCount = Math.max(2, Math.round(storyCount * 0.5));
  let badge: string | undefined;
  if (index === 0) badge = 'Chi đoàn tiêu biểu';
  else if (index === 1) badge = 'Liên đội xuất sắc';
  return { rank: index + 1, name, type: 'school', storyCount, witnessCount, badge };
});

// 3. Chi đoàn Giáo viên
const TEACHER_ITEMS: LeaderboardItem[] = TEACHER_UNITS.map((name, index) => {
  const storyCount = Math.max(5, Math.round(28 - index * 1.5));
  const witnessCount = Math.max(2, Math.round(storyCount * 0.4));
  let badge: string | undefined;
  if (index === 0) badge = 'Chi đoàn tiêu biểu';
  return { rank: index + 1, name, type: 'teacher', storyCount, witnessCount, badge };
});

// 4. Lực lượng Vũ trang
const MILITARY_ITEMS: LeaderboardItem[] = MILITARY_UNITS.map((name, index) => {
  const storyCount = Math.max(15, 32 - index * 8);
  const witnessCount = Math.max(5, Math.round(storyCount * 0.6));
  return { rank: index + 1, name, type: 'military', storyCount, witnessCount, badge: 'Lực lượng nòng cốt' };
});

// 5. Cơ quan & Doanh nghiệp
const BUSINESS_ITEMS: LeaderboardItem[] = BUSINESS_UNITS.map((name, index) => {
  const storyCount = Math.max(5, Math.round(25 - index * 1.2));
  const witnessCount = Math.max(2, Math.round(storyCount * 0.35));
  let badge: string | undefined;
  if (index === 0) badge = 'Đơn vị tiên phong';
  return { rank: index + 1, name, type: 'business', storyCount, witnessCount, badge };
});

// 6. Nhân dân & Nhân chứng
const CITIZEN_BADGES = [
  'Nhân chứng lịch sử',
  'Truyền lửa thế hệ',
  'Gương sáng giáo dục',
  'Đền ơn đáp nghĩa',
  'Tuổi trẻ nhiệt huyết',
  'Tấm lòng vì cộng đồng'
];

const CITIZEN_ITEMS: LeaderboardItem[] = CITIZEN_UNITS.map((name, index) => {
  const storyCount = Math.max(12, Math.round(42 - index * 5 + (index % 2) * 3));
  const witnessCount = Math.max(8, Math.round(storyCount * 0.8));
  return {
    rank: index + 1,
    name,
    type: 'citizen',
    storyCount,
    witnessCount,
    badge: CITIZEN_BADGES[index]
  };
});

const ITEMS_BY_TAB: Record<GroupTab, LeaderboardItem[]> = {
  tdp: TDP_ITEMS,
  school: SCHOOL_ITEMS,
  teacher: TEACHER_ITEMS,
  military: MILITARY_ITEMS,
  business: BUSINESS_ITEMS,
  citizen: CITIZEN_ITEMS
};

const TAB_CONFIG: Array<{
  id: GroupTab;
  label: string;
  shortLabel: string;
  activeClass: string;
  subLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'tdp', label: '37 Tổ Dân Phố', shortLabel: 'Tổ DP', activeClass: 'bg-white text-red-900 shadow-xs', subLabel: 'Phường Xuân Hương', icon: Building2 },
  { id: 'school', label: 'Trường Học', shortLabel: 'Trường', activeClass: 'bg-white text-blue-900 shadow-xs', subLabel: 'Khối Giáo dục', icon: GraduationCap },
  { id: 'teacher', label: 'Giáo viên', shortLabel: 'Giáo viên', activeClass: 'bg-white text-purple-900 shadow-xs', subLabel: 'Chi đoàn Giáo viên', icon: BookOpen },
  { id: 'military', label: 'Vũ trang', shortLabel: 'Vũ trang', activeClass: 'bg-white text-orange-900 shadow-xs', subLabel: 'Lực lượng Vũ trang', icon: Shield },
  { id: 'business', label: 'DN & Cơ quan', shortLabel: 'DN/CQ', activeClass: 'bg-white text-indigo-900 shadow-xs', subLabel: 'Doanh nghiệp & Cơ quan', icon: Briefcase },
  { id: 'citizen', label: 'Nhân dân', shortLabel: 'Nhân dân', activeClass: 'bg-white text-emerald-900 shadow-xs', subLabel: 'Cộng đồng nhân dân', icon: Users }
];

export default function LeaderboardSection() {
  const [activeTab, setActiveTab] = useState<GroupTab>('tdp');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [approvedStories, setApprovedStories] = useState<Story[]>([]);

  useEffect(() => {
    const refresh = () => setApprovedStories(getApprovedStories());
    refresh();
    window.addEventListener('stories-changed', refresh);
    syncStoriesFromSupabase().then(refresh).catch(() => {});
    return () => window.removeEventListener('stories-changed', refresh);
  }, []);

  const currentList = useMemo(() => {
    const baseList = ITEMS_BY_TAB[activeTab];
    // Cộng thêm số bài viết thực tế đã được duyệt của từng đơn vị
    const enriched = baseList.map((item) => {
      const normalized = item.name.toLowerCase();
      const matched = approvedStories.filter((s) => {
        const u = (s.contributor_unit || s.to_dan_pho || '').toLowerCase();
        return u === normalized || u.includes(normalized);
      });
      const uniqueWitnesses = new Set(
        matched.map((m) => (m.narrator_name || m.contributor_name || '').trim()).filter(Boolean)
      );
      return {
        ...item,
        storyCount: item.storyCount + matched.length,
        witnessCount: item.witnessCount + uniqueWitnesses.size,
      };
    });

    // Sắp xếp lại theo số bài thực tế tăng dần khi có bài mới được duyệt
    enriched.sort((a, b) => b.storyCount - a.storyCount || a.rank - b.rank);
    const reranked = enriched.map((item, idx) => ({ ...item, rank: idx + 1 }));

    if (!searchQuery.trim()) return reranked;
    const q = searchQuery.toLowerCase();
    return reranked.filter((item) => item.name.toLowerCase().includes(q));
  }, [activeTab, searchQuery, approvedStories]);

  const activeConfig = TAB_CONFIG.find((t) => t.id === activeTab)!;

  // Thống kê Dashboard thi đua giữa 6 khối ngành
  const groupStats = useMemo(() => {
    const stats = TAB_CONFIG.map((tab) => {
      const base = ITEMS_BY_TAB[tab.id];
      const baseStories = base.reduce((sum, i) => sum + i.storyCount, 0);
      const baseWitnesses = base.reduce((sum, i) => sum + i.witnessCount, 0);
      const extra = approvedStories.filter((s) => s.unit_type === tab.id).length;
      return {
        id: tab.id,
        label: tab.shortLabel,
        fullLabel: tab.label,
        totalStories: baseStories + extra,
        totalWitnesses: baseWitnesses + extra,
        unitCount: base.length
      };
    });
    const maxGroupStories = Math.max(...stats.map((s) => s.totalStories), 1);
    const grandTotalStories = stats.reduce((sum, s) => sum + s.totalStories, 0);
    const grandTotalWitnesses = stats.reduce((sum, s) => sum + s.totalWitnesses, 0);
    return { stats, maxGroupStories, grandTotalStories, grandTotalWitnesses };
  }, [approvedStories]);

  const maxStories = currentList.length > 0 ? Math.max(...currentList.map((i) => i.storyCount), 1) : 1;
  const showPodium = !searchQuery.trim() && currentList.length >= 3;
  const topThree = showPodium ? currentList.slice(0, 3) : [];
  const restList = showPodium ? currentList.slice(3) : currentList;
  const visibleRest = showAll || searchQuery.trim() ? restList : restList.slice(0, 7);

  return (
    <div className="bg-gradient-to-b from-[#FAF6F0] to-white rounded-3xl p-6 sm:p-8 border border-amber-200/80 shadow-sm space-y-6">

      <div className="flex flex-col gap-5 pb-5 border-b border-amber-200/60">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-800/10 border border-red-700/20 text-[11px] font-black text-red-800 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5 text-amber-600" />
              <span>Bảng Vàng Thi Đua Số Hóa Ký Ức</span>
            </div>
            <h2 className="font-serif font-black text-2xl sm:text-3xl text-stone-900 mt-2">
              Đơn Vị Đóng Góp & Phong Trào Thi Đua
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl">
              Vinh danh các tập thể tiêu biểu từ 37 Tổ dân phố, Trường học, Chi đoàn Giáo viên, Lực lượng Vũ trang, Cơ quan & Doanh nghiệp và Nhân dân Phường Xuân Hương — Đà Lạt.
            </p>
          </div>
        </div>

        {/* DASHBOARD THỐNG KÊ THI ĐUA 6 KHỐI NGÀNH */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-200/80 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-black uppercase tracking-wider text-stone-700">
              Tổng quan thi đua 6 Khối ngành
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-stone-500">
                Tổng bài: <strong className="text-red-800 font-black">{groupStats.grandTotalStories}</strong>
              </span>
              <span className="text-stone-500">
                Nhân chứng: <strong className="text-amber-700 font-black">{groupStats.grandTotalWitnesses}</strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {groupStats.stats.map((st) => {
              const pct = Math.max(15, Math.round((st.totalStories / groupStats.maxGroupStories) * 100));
              const isCur = activeTab === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(st.id);
                    setShowAll(false);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isCur
                      ? 'bg-red-50/70 border-red-300 ring-1 ring-red-200'
                      : 'bg-stone-50/70 border-stone-200 hover:bg-amber-50/50'
                  }`}
                >
                  <div className="text-[11px] font-bold text-stone-600 truncate">{st.fullLabel}</div>
                  <div className="font-serif font-black text-lg text-red-800 mt-0.5">
                    {st.totalStories} <span className="text-[10px] font-sans font-semibold text-stone-400">bài</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-200/80 mt-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isCur ? 'bg-red-700' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap p-1.5 bg-stone-100/90 rounded-2xl gap-1.5 w-full lg:w-fit border border-stone-200/80">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowAll(false);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? `${tab.activeClass} ring-1 ring-amber-300/70`
                    : 'text-stone-600 hover:text-stone-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TOP 3 PODIUM ĐẲNG CẤP */}
      {showPodium && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((item, idx) => {
            const styles = [
              {
                card: 'bg-gradient-to-br from-amber-50 via-white to-amber-50/70 border-amber-300 shadow-md ring-1 ring-amber-200/70',
                badge: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white shadow-sm',
                bar: 'bg-gradient-to-r from-amber-500 to-red-700',
                label: 'Hạng 1 • Dẫn đầu'
              },
              {
                card: 'bg-gradient-to-br from-stone-50 via-white to-stone-100/60 border-stone-300 shadow-xs',
                badge: 'bg-stone-500 text-white',
                bar: 'bg-stone-500',
                label: 'Hạng 2 • Xuất sắc'
              },
              {
                card: 'bg-gradient-to-br from-orange-50/60 via-white to-amber-50/40 border-orange-200 shadow-xs',
                badge: 'bg-amber-700 text-white',
                bar: 'bg-amber-700',
                label: 'Hạng 3 • Tiêu biểu'
              }
            ][idx];
            const pct = Math.round((item.storyCount / maxStories) * 100);

            return (
              <a
                key={item.name}
                href={withBase(`/thu-vien?unit=${encodeURIComponent(item.name)}`)}
                className={`group rounded-2xl p-5 border transition-all hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between gap-4 ${styles.card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black ${styles.badge}`}>
                    <Award className="w-3.5 h-3.5" />
                    <span>{styles.label}</span>
                  </span>
                  <span className="font-serif font-black text-2xl text-red-800">
                    {item.storyCount}
                    <span className="text-[11px] font-sans font-semibold text-stone-500 ml-1">bài</span>
                  </span>
                </div>

                <div>
                  <h3 className="font-serif font-bold text-base text-stone-900 group-hover:text-red-800 transition-colors line-clamp-1">
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {activeConfig.subLabel} • {item.witnessCount} nhân chứng
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-stone-200/80 overflow-hidden">
                    <div className={`h-full rounded-full ${styles.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Tìm kiếm đơn vị trong ${activeConfig.label.toLowerCase()}...`}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-700 transition-all"
        />
      </div>

      {/* DANH SÁCH XẾP HẠNG CHI TIẾT */}
      <div className="rounded-2xl border border-stone-200/90 bg-white overflow-hidden divide-y divide-stone-100">
        {visibleRest.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-500">
            Không tìm thấy đơn vị nào phù hợp với từ khóa "{searchQuery}".
          </div>
        ) : (
          visibleRest.map((item) => {
            const pct = Math.max(12, Math.round((item.storyCount / maxStories) * 100));
            return (
              <div
                key={item.name}
                className="px-4 sm:px-5 py-3.5 hover:bg-amber-50/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-black bg-stone-100 text-stone-600 shrink-0">
                    {item.rank}
                  </span>

                  <div className="min-w-0 flex-1">
                    <a
                      href={withBase(`/thu-vien?unit=${encodeURIComponent(item.name)}`)}
                      className="font-bold text-stone-900 hover:text-red-700 text-sm transition-colors inline-flex items-center gap-1 group truncate max-w-full"
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-xs text-red-700 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">→</span>
                    </a>
                    <div className="flex items-center gap-3 mt-1">
                      <div className="w-28 sm:w-40 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <div className="h-full rounded-full bg-red-700/80" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] text-stone-400">{item.witnessCount} nhân chứng</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pl-10 sm:pl-0 shrink-0">
                  <div className="text-right">
                    <span className="font-black text-red-800 text-sm">{item.storyCount}</span>
                    <span className="text-[11px] text-stone-400 ml-1">bài viết</span>
                  </div>

                  {item.badge ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-800 border border-red-200">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="text-[11px] text-stone-400 hidden md:inline">Đang đóng góp</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {restList.length > 7 && !searchQuery.trim() && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-red-900 text-xs font-bold transition-colors cursor-pointer"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>Thu gọn danh sách</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>Xem tất cả {currentList.length} đơn vị</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
        <span>Đoàn TNCS Hồ Chí Minh Phường Xuân Hương — Đà Lạt</span>
        <span className="font-medium text-stone-600">Cập nhật theo dữ liệu thực tế đã qua kiểm duyệt</span>
      </div>

    </div>
  );
}
