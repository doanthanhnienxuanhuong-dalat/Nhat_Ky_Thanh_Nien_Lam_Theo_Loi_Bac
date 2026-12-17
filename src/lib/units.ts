/**
 * Danh mục Phân loại Đơn vị Đóng góp cho Dự án:
 * "NHẬT KÝ THANH NIÊN LÀM THEO LỜI BÁC" — Phường Xuân Hương, Đà Lạt
 * Bao gồm:
 * 1. Khối 37 Tổ Dân Phố (Phường Xuân Hương)
 * 2. Khối Trường Học (THPT, THCS, Tiểu học, Mầm non)
 * 3. Khối Chi đoàn Giáo viên (Mầm non, Tiểu học, THCS)
 * 4. Khối Lực lượng Vũ trang (Công an, Quân sự)
 * 5. Khối Cơ quan & Doanh nghiệp (Ngân hàng, Y tế, Dịch vụ)
 * 6. Khối Người dân & Cựu chiến binh
 */

export type UnitType = 'tdp' | 'school' | 'teacher' | 'military' | 'business' | 'citizen' | 'other';

export interface ContributorUnitOption {
  id: string;
  name: string;
  type: UnitType;
  groupName: string;
  badge: string;
}

// 1. DANH SÁCH 37 TỔ DÂN PHỐ PHƯỜNG XUÂN HƯƠNG — ĐÀ LẠT
export const TDP_UNITS: string[] = [
  'Tổ dân phố Nguyễn Văn Trỗi',
  'Tổ dân phố Hòa Bình',
  'Tổ dân phố Ánh Sáng',
  'Tổ dân phố Đa Hòa',
  'Tổ dân phố Tô Ngọc Vân',
  'Tổ dân phố Lý Tự Trọng',
  'Tổ dân phố Bùi Thị Xuân',
  'Tổ dân phố Mỹ Lộc',
  'Tổ dân phố Phan Đình Phùng',
  'Tổ dân phố Phạm Ngũ Lão',
  'Tổ dân phố Trần Phú',
  'Tổ dân phố Xuân An',
  'Tổ dân phố Hà Huy Tập',
  'Tổ dân phố Tân Bình',
  'Tổ dân phố Ba Tháng Tư',
  'Tổ dân phố Đặng Thái Thân',
  'Tổ dân phố An Bình',
  'Tổ dân phố Nguyễn Trung Trực',
  'Tổ dân phố Tân Lạc',
  'Tổ dân phố Prenn',
  'Tổ dân phố Trường Chinh',
  'Tổ dân phố Mạc Đĩnh Chi',
  'Tổ dân phố Huỳnh Thúc Kháng',
  'Tổ dân phố Đồng Tâm',
  'Tổ dân phố Nam Thiên',
  'Tổ dân phố Ngô Thì Sỹ',
  'Tổ dân phố Lê Hồng Phong',
  'Tổ dân phố Hoàng Hoa Thám',
  'Tổ dân phố Trần Quang Diệu',
  'Tổ dân phố Trần Quý Cáp',
  'Tổ dân phố Khe Sanh',
  'Tổ dân phố Yersin',
  'Tổ dân phố Trần Hưng Đạo',
  'Tổ dân phố Nguyễn Du',
  'Tổ dân phố An Sơn 1',
  'Tổ dân phố An Sơn 2',
  'Tổ dân phố Phạm Hồng Thái'
];

// 2. KHỐI TRƯỜNG HỌC TẠI PHƯỜNG XUÂN HƯƠNG — ĐÀ LẠT
export const SCHOOL_UNITS: string[] = [
  'Trường Cao đẳng Sư phạm Đà Lạt',
  'THPT Chuyên Thăng Long',
  'THPT Trần Phú',
  'THPT Bùi Thị Xuân',
  'THCS & THPT Tây Sơn',
  'THCS Quang Trung',
  'THCS Nguyễn Du',
  'THCS Phan Chu Trinh',
  'TH&THCS Xuân Hương',
  'Trường Tiểu học Lê Qúy Đôn',
  'Trường Tiểu học Đoàn Thị Điểm',
  'Trường Tiểu học Hùng Vương',
  'Trường Tiểu học Mê Linh',
  'Trường Tiểu học Trưng Vương',
  'Trường Mầm non Hoa Hồng',
  'Trường Mầm non Phượng Tím',
  'Trường Mầm non Anh Đào',
  'TT Giáo dục Thường xuyên Đà Lạt'
];

// 3. KHỐI CHI ĐOÀN GIÁO VIÊN
export const TEACHER_UNITS: string[] = [
  'Chi đoàn giáo viên Mầm Non Hoa Hồng',
  'Chi đoàn giáo viên Mầm Non Phượng Tím',
  'Chi đoàn giáo viên Mầm Non Anh Đào',
  'Chi đoàn giáo viên TH Lê Qúy Đôn',
  'Chi đoàn giáo viên TH Đoàn Thị Điểm',
  'Liên Chi đoàn giáo viên TH Hùng Vương',
  'Chi đoàn giáo viên TH Mê Linh',
  'Chi đoàn giáo viên TH Trưng Vương',
  'Chi đoàn giáo viên THCS Quang Trung',
  'Chi đoàn giáo viên THCS Nguyễn Du',
  'Chi đoàn giáo viên THCS Phan Chu Trinh',
  'Chi đoàn giáo viên TH & THCS Xuân Hương'
];

// 4. KHỐI LỰC LƯỢNG VŨ TRANG
export const MILITARY_UNITS: string[] = [
  'Đoàn Thanh niên Công an',
  'Chi đoàn Quân sự'
];

// 5. KHỐI CƠ QUAN & DOANH NGHIỆP
export const BUSINESS_UNITS: string[] = [
  'Chi đoàn Paster',
  'Chi đoàn Trung tâm Y Tế',
  'Chi đoàn Ngân hàng TMCP Đầu tư & Phát triển Việt Nam (BIDV)',
  'Đoàn cơ sở BIDV',
  'Đoàn cơ sở Agribank',
  'Đoàn cơ sở Viettinbank',
  'Đoàn cơ sở Vietcombank',
  'Chi đoàn Ngân hàng Co-op Bank (Hợp tác CN Lâm Đồng)',
  'Chi đoàn Công ty cổ phần Dịch vụ Đô thị Đà Lạt',
  'Chi đoàn Trung tâm Y tế khu vực Đà Lạt',
  'Chi đoàn Công ty cổ phần Sài Gòn - Đà Lạt'
];

// 6. KHỐI NGƯỜI DÂN & NHÂN CHỨNG LỊCH SỬ
export const CITIZEN_UNITS: string[] = [
  'Hội Cựu chiến binh Phường Xuân Hương',
  'CLB Cựu Cán bộ Đoàn — Thanh niên xung phong',
  'Hội Cựu Giáo chức & Trí thức P. Xuân Hương',
  'Nhân dân & Gia đình có công cách mạng',
  'Đoàn viên thanh niên & Sinh viên tự do',
  'Cá nhân / Đơn vị hảo tâm khác'
];

// Nhóm danh mục tổng hợp
export const ALL_UNIT_GROUPS = [
  {
    type: 'tdp' as const,
    label: 'Khối 37 Tổ Dân Phố',
    badge: 'Tổ Dân Phố',
    icon: 'Building2',
    items: TDP_UNITS
  },
  {
    type: 'school' as const,
    label: 'Khối Trường Học',
    badge: 'Trường Học',
    icon: 'GraduationCap',
    items: SCHOOL_UNITS
  },
  {
    type: 'teacher' as const,
    label: 'Khối Chi đoàn Giáo viên',
    badge: 'Giáo viên',
    icon: 'BookOpen',
    items: TEACHER_UNITS
  },
  {
    type: 'military' as const,
    label: 'Khối Lực lượng Vũ trang',
    badge: 'Lực lượng Vũ trang',
    icon: 'Shield',
    items: MILITARY_UNITS
  },
  {
    type: 'business' as const,
    label: 'Khối Cơ quan & Doanh nghiệp',
    badge: 'Doanh nghiệp',
    icon: 'Briefcase',
    items: BUSINESS_UNITS
  },
  {
    type: 'citizen' as const,
    label: 'Người Dân & Nhân Chứng Lịch Sử',
    badge: 'Nhân Chứng',
    icon: 'Users',
    items: CITIZEN_UNITS
  }
];

export function getUnitBadge(unitName?: string): { text: string; colorClass: string; type: string; icon: string } {
  if (!unitName || unitName.trim() === '' || unitName === 'Đơn vị' || unitName.toLowerCase() === 'khác') {
    return {
      text: 'Ký Ức Lịch Sử',
      colorClass: 'bg-gradient-to-r from-red-900/90 to-amber-900/90 text-amber-200 border-amber-500/40 shadow-xs',
      type: 'history',
      icon: 'BookOpen'
    };
  }

  // 1. Khối 37 Tổ dân phố
  if (unitName.includes('Tổ dân phố') || unitName.includes('TDP') || TDP_UNITS.includes(unitName)) {
    const shortName = unitName.replace('Tổ dân phố ', 'TDP ').replace(' — Phường Xuân Hương', '');
    return {
      text: shortName.length > 25 ? 'Tổ Dân Phố' : shortName,
      colorClass: 'bg-red-50 text-red-900 border-red-200/90 font-bold',
      type: 'tdp',
      icon: 'Building2'
    };
  }

  // 2. Khối Chi đoàn Giáo viên (kiểm tra trước Trường học vì tên có chứa TH/THCS)
  if (
    TEACHER_UNITS.includes(unitName) ||
    unitName.includes('Chi đoàn giáo viên') ||
    unitName.includes('Liên Chi đoàn giáo viên')
  ) {
    const shortName = unitName
      .replace('Chi đoàn giáo viên ', '')
      .replace('Liên Chi đoàn giáo viên ', 'Liên CĐ ');
    return {
      text: shortName.length > 25 ? 'Chi đoàn Giáo viên' : shortName,
      colorClass: 'bg-purple-50 text-purple-900 border-purple-200/90 font-bold',
      type: 'teacher',
      icon: 'BookOpen'
    };
  }

  // 3. Khối Trường học
  if (
    SCHOOL_UNITS.includes(unitName) ||
    unitName.includes('Trường') ||
    unitName.includes('Liên đội') ||
    unitName.includes('THPT') ||
    unitName.includes('THCS') ||
    unitName.includes('TT Giáo dục')
  ) {
    const shortName = unitName.replace('Trường ', '').replace(' — Đà Lạt', '');
    return {
      text: shortName.length > 25 ? 'Trường Học' : shortName,
      colorClass: 'bg-blue-50 text-blue-900 border-blue-200/90 font-bold',
      type: 'school',
      icon: 'GraduationCap'
    };
  }

  // 4. Khối Lực lượng Vũ trang
  if (
    MILITARY_UNITS.includes(unitName) ||
    unitName.includes('Công an') ||
    unitName.includes('Quân sự')
  ) {
    return {
      text: unitName.length > 25 ? 'Lực lượng Vũ trang' : unitName,
      colorClass: 'bg-orange-50 text-orange-900 border-orange-200/90 font-bold',
      type: 'military',
      icon: 'Shield'
    };
  }

  // 5. Khối Cơ quan & Doanh nghiệp (Ngân hàng, Y tế, Dịch vụ)
  if (
    BUSINESS_UNITS.includes(unitName) ||
    unitName.includes('Ngân hàng') ||
    unitName.includes('BIDV') ||
    unitName.includes('Agribank') ||
    unitName.includes('Viettinbank') ||
    unitName.includes('Vietcombank') ||
    unitName.includes('Co-op') ||
    unitName.includes('Y Tế') ||
    unitName.includes('Y tế') ||
    unitName.includes('Dịch vụ') ||
    unitName.includes('Paster') ||
    unitName.includes('Sài Gòn')
  ) {
    const shortName = unitName.replace('Chi đoàn ', '').replace('Đoàn cơ sở ', '');
    return {
      text: shortName.length > 25 ? 'Doanh nghiệp' : shortName,
      colorClass: 'bg-indigo-50 text-indigo-900 border-indigo-200/90 font-bold',
      type: 'business',
      icon: 'Briefcase'
    };
  }

  // 6. Khối Người dân & Cựu chiến binh
  if (
    CITIZEN_UNITS.includes(unitName) ||
    unitName.includes('Cựu chiến binh') ||
    unitName.includes('Nhân chứng') ||
    unitName.includes('Người dân') ||
    unitName.includes('Nhân dân') ||
    unitName.includes('Hội') ||
    unitName.includes('CLB') ||
    unitName.includes('Gia đình')
  ) {
    return {
      text: unitName.length > 25 ? 'Nhân Chứng Lịch Sử' : unitName,
      colorClass: 'bg-emerald-50 text-emerald-900 border-emerald-200/90 font-bold',
      type: 'citizen',
      icon: 'Users'
    };
  }

  // Default
  return {
    text: unitName.length > 24 ? unitName.substring(0, 22) + '...' : unitName,
    colorClass: 'bg-amber-50 text-amber-900 border-amber-300/80 font-bold',
    type: 'custom',
    icon: 'Zap'
  };
}
