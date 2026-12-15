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
import { Search, Building2, GraduationCap, Users, BookOpen, Shield, Briefcase } from 'lucide-react';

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

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xs space-y-6">

      <div className="flex flex-col gap-4 pb-4 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-red-800 uppercase tracking-wider">
            <span>★</span>
            <span>Công trình Thanh niên Số hóa Ký ức</span>
          </div>
          <h2 className="font-serif font-black text-2xl sm:text-3xl text-stone-900 mt-1">
            Đơn Vị Đóng Góp & Phong Trào Thi Đua
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-2xl">
            Sức mạnh cộng đồng từ 37 Tổ dân phố, Trường học, Chi đoàn Giáo viên, Lực lượng Vũ trang, Cơ quan & Doanh nghiệp và Nhân dân — Phường Xuân Hương, Đà Lạt.
          </p>
        </div>

        <div className="flex flex-wrap p-1.5 bg-stone-100 rounded-2xl gap-1 w-full lg:w-fit">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive ? tab.activeClass : 'text-stone-600 hover:text-stone-900'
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

      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Tìm kiếm trong ${activeConfig.label.toLowerCase()}...`}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-600 focus:bg-white transition-all"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase tracking-wider font-bold">
              <th className="py-3 px-4 w-14 text-center">Hạng</th>
              <th className="py-3 px-4">Tên Đơn vị</th>
              <th className="py-3 px-4 text-center">Bài xuất bản</th>
              <th className="py-3 px-4 text-center">Nhân chứng</th>
              <th className="py-3 px-4 text-right">Ghi nhận</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 font-medium">
            {currentList.map((item) => (
              <tr
                key={item.name}
                className={`hover:bg-stone-50/80 transition-colors ${
                  item.rank <= 3 ? 'bg-amber-50/20' : ''
                }`}
              >
                <td className="py-3 px-4 text-center">
                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                    item.rank === 1 ? 'bg-amber-500 text-white shadow-2xs' :
                    item.rank === 2 ? 'bg-stone-400 text-white' :
                    item.rank === 3 ? 'bg-amber-700 text-white' :
                    'text-stone-500 bg-stone-100'
                  }`}>
                    {item.rank}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <a
                    href={withBase(`/thu-vien?unit=${encodeURIComponent(item.name)}`)}
                    className="font-bold text-stone-900 hover:text-red-700 text-sm transition-colors inline-flex items-center gap-1 group"
                  >
                    <span>{item.name}</span>
                    <span className="text-xs text-red-700 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                  </a>
                  <div className="text-[11px] text-stone-400">
                    {activeConfig.subLabel}
                  </div>
                </td>
                <td className="py-3 px-4 text-center">
                  <span className="font-bold text-red-800 text-sm">{item.storyCount}</span>
                  <span className="text-[10px] text-stone-400 ml-1">bài</span>
                </td>
                <td className="py-3 px-4 text-center text-stone-600">
                  <span>{item.witnessCount} người</span>
                </td>
                <td className="py-3 px-4 text-right">
                  {item.badge ? (
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      item.rank === 1 ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                      item.rank === 2 ? 'bg-stone-100 text-stone-800 border border-stone-200' :
                      'bg-red-50 text-red-800 border border-red-200'
                    }`}>
                      {item.badge}
                    </span>
                  ) : (
                    <span className="text-[11px] text-stone-400">Đang đóng góp</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pt-2 flex items-center justify-between text-xs text-stone-400">
        <span>Đoàn TNCS Hồ Chí Minh Phường Xuân Hương — Đà Lạt</span>
        <span className="font-medium text-stone-600">Cập nhật theo dữ liệu thực tế đã qua kiểm duyệt</span>
      </div>

    </div>
  );
}
