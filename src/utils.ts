import { ScheduleEvent } from './types';

// Format Date helper (YYYY-MM-DD)
export function getRelativeDateString(offsetDays: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate high-quality relative mock events
export function getInitialEvents(): ScheduleEvent[] {
  return [
    {
      id: 'mock-1',
      title: '💻 주간 팀 주간 스탠드업 회의',
      description: '팀원들과 주간 업무 현황을 공유하고 스프린트 개발 항목을 점검하는 회의입니다.',
      date: getRelativeDateString(0), // Today
      startTime: '10:00',
      endTime: '11:00',
      category: 'work',
      priority: 'high',
      color: '#3b82f6',
      completed: false,
      notificationEnabled: true,
    },
    {
      id: 'mock-2',
      title: '🧘 저녁 요가 및 스트레칭',
      description: '하루의 피로를 풀기 위해 매트에서 30분간 전신 스트레칭을 진행합니다.',
      date: getRelativeDateString(0), // Today
      startTime: '19:30',
      endTime: '20:15',
      category: 'health',
      priority: 'low',
      color: '#f43f5e',
      completed: false,
      notificationEnabled: false,
    },
    {
      id: 'mock-3',
      title: '📚 리액트 19 신기능 독서 및 학습',
      description: 'React Server Actions와 useOptimistic, useActionState 등 최신 훅 명세를 정리하고 간단한 예제를 실습합니다.',
      date: getRelativeDateString(0), // Today
      startTime: '14:00',
      endTime: '16:00',
      category: 'study',
      priority: 'medium',
      color: '#10b981',
      completed: true,
      notificationEnabled: true,
    },
    {
      id: 'mock-4',
      title: '🛒 주말 장보기 및 밀프렙',
      description: '다음 주 먹을 식자재 대형마트 구매 목록: 닭가슴살, 파프리카, 오트밀, 요거트.',
      date: getRelativeDateString(1), // Tomorrow
      startTime: '11:30',
      endTime: '13:00',
      category: 'personal',
      priority: 'medium',
      color: '#6366f1',
      completed: false,
      notificationEnabled: true,
    },
    {
      id: 'mock-5',
      title: '🍕 가족 저녁 식사 약속',
      description: '오랜만에 본가에 내려가 함께 삼겹살을 먹으며 이야기 나누기.',
      date: getRelativeDateString(2), // Day after tomorrow
      startTime: '18:00',
      endTime: '20:30',
      category: 'family',
      priority: 'high',
      color: '#8b5cf6',
      completed: false,
      notificationEnabled: true,
    },
    {
      id: 'mock-6',
      title: '🦷 안과 정기 검진 예약',
      description: '강남 밝은안과의원 정기 검진 및 시력 점검 약속.',
      date: getRelativeDateString(-1), // Yesterday
      startTime: '09:30',
      endTime: '10:30',
      category: 'health',
      priority: 'low',
      color: '#f43f5e',
      completed: true,
      notificationEnabled: false,
    },
    {
      id: 'mock-7',
      title: '📑 부서 실적 보고서 마감',
      description: '2분기 부서 성과 및 지표 개선 보고서 작성 및 본부장님 메일 전송.',
      date: getRelativeDateString(-2), // 2 Days ago
      startTime: '15:00',
      endTime: '17:00',
      category: 'work',
      priority: 'high',
      color: '#3b82f6',
      completed: true,
      notificationEnabled: true,
    }
  ];
}

// Category details for rendering
export const CATEGORY_MAP = {
  personal: { label: '개인', color: 'bg-indigo-500', text: 'text-indigo-500', border: 'border-indigo-500/20', rawColor: '#6366f1' },
  work: { label: '업무', color: 'bg-amber-500', text: 'text-amber-500', border: 'border-amber-500/20', rawColor: '#3b82f6' },
  study: { label: '학업', color: 'bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500/20', rawColor: '#10b981' },
  health: { label: '건강', color: 'bg-rose-500', text: 'text-rose-500', border: 'border-rose-500/20', rawColor: '#f43f5e' },
  family: { label: '가족', color: 'bg-violet-500', text: 'text-violet-500', border: 'border-violet-500/20', rawColor: '#8b5cf6' },
};

// Priority details for rendering
export const PRIORITY_MAP = {
  low: { label: '낮음', color: 'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300' },
  medium: { label: '보통', color: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  high: { label: '높음', color: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300' },
};

// Android theme palette mapping
export const THEME_PALETTES = {
  m3: {
    primary: 'bg-[#6750A4] text-white dark:bg-[#D0BCFF] dark:text-[#381E72]',
    primaryText: 'text-[#6750A4] dark:text-[#D0BCFF]',
    accent: 'bg-[#E8DEF8] dark:bg-[#4F378B]/50 text-[#21005D] dark:text-[#E8DEF8]',
    border: 'border-[#CAC4D0] dark:border-[#49454F]',
    ring: 'ring-[#6750A4] dark:ring-[#D0BCFF]',
    raw: '#6750A4'
  },
  indigo: {
    primary: 'bg-indigo-600 text-white dark:bg-indigo-500',
    primaryText: 'text-indigo-600 dark:text-indigo-400',
    accent: 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-100 dark:border-indigo-950',
    ring: 'ring-indigo-500',
    raw: '#4f46e5'
  },
  emerald: {
    primary: 'bg-emerald-600 text-white dark:bg-emerald-500',
    primaryText: 'text-emerald-600 dark:text-emerald-400',
    accent: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-100 dark:border-emerald-950',
    ring: 'ring-emerald-500',
    raw: '#059669'
  },
  amber: {
    primary: 'bg-amber-600 text-white dark:bg-amber-500',
    primaryText: 'text-amber-600 dark:text-amber-400',
    accent: 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
    border: 'border-amber-100 dark:border-amber-950',
    ring: 'ring-amber-500',
    raw: '#d97706'
  },
  rose: {
    primary: 'bg-rose-600 text-white dark:bg-rose-500',
    primaryText: 'text-rose-600 dark:text-rose-400',
    accent: 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300',
    border: 'border-rose-100 dark:border-rose-950',
    ring: 'ring-rose-500',
    raw: '#e11d48'
  },
  violet: {
    primary: 'bg-violet-600 text-white dark:bg-violet-500',
    primaryText: 'text-violet-600 dark:text-violet-400',
    accent: 'bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300',
    border: 'border-violet-100 dark:border-violet-950',
    ring: 'ring-violet-500',
    raw: '#7c3aed'
  },
  slate: {
    primary: 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-black',
    primaryText: 'text-zinc-800 dark:text-zinc-200',
    accent: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300',
    border: 'border-zinc-200 dark:border-zinc-800',
    ring: 'ring-zinc-600',
    raw: '#27272a'
  }
};

// Wallpaper list (beautiful gradients)
export const WALLPAPERS = [
  'from-sky-400 via-indigo-500 to-purple-600', // Material Default
  'from-emerald-400 via-teal-500 to-cyan-600',  // Forest Sage
  'from-pink-400 via-rose-500 to-amber-500',    // Sunset Glow
  'from-zinc-700 via-slate-800 to-zinc-950',    // Dark Cyber
  'from-violet-500 via-purple-600 to-pink-500',  // Lavender Dream
];

// Helper to convert English day to Korean day
export function getKoreanDayOfWeek(dateStr: string): string {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const day = new Date(dateStr).getDay();
  return days[day];
}

// Helper to check if a date is today
export function isToday(dateStr: string): boolean {
  const todayStr = getRelativeDateString(0);
  return dateStr === todayStr;
}

// Helper to get formatted Korean date like "6월 30일 (화)"
export function formatKoreanDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  const dow = getKoreanDayOfWeek(dateStr);
  return `${month}월 ${day}일 (${dow})`;
}
