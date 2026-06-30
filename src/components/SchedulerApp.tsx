import React, { useState, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Clock, 
  Tag, 
  Check, 
  BarChart3, 
  Sliders, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Bell, 
  BellOff, 
  AlertCircle, 
  CheckCircle2, 
  RotateCcw,
  CalendarDays,
  ListTodo
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ScheduleEvent, EventCategory, EventPriority, AndroidActiveTab, AndroidThemeSeed } from '../types';
import { CATEGORY_MAP, PRIORITY_MAP, THEME_PALETTES, formatKoreanDate, getKoreanDayOfWeek, getInitialEvents, getRelativeDateString } from '../utils';

interface SchedulerAppProps {
  events: ScheduleEvent[];
  setEvents: React.Dispatch<React.SetStateAction<ScheduleEvent[]>>;
  activeTab: AndroidActiveTab;
  setActiveTab: (tab: AndroidActiveTab) => void;
  onAddNotification: (title: string, message: string, icon: string, eventId?: string) => void;
  themeSeed: AndroidThemeSeed;
  setThemeSeed: (seed: AndroidThemeSeed) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  onCloseApp: () => void;
}

export default function SchedulerApp({
  events,
  setEvents,
  activeTab,
  setActiveTab,
  onAddNotification,
  themeSeed,
  setThemeSeed,
  isDarkMode,
  setIsDarkMode,
  onCloseApp
}: SchedulerAppProps) {
  // Navigation & Filter States
  const [selectedDate, setSelectedDate] = useState<string>(getRelativeDateString(0));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');
  const [selectedPriority, setSelectedPriority] = useState<EventPriority | 'all'>('all');
  
  // Sheet States (Add / Edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDate, setFormDate] = useState(getRelativeDateString(0));
  const [formStart, setFormStart] = useState('10:00');
  const [formEnd, setFormEnd] = useState('11:00');
  const [formCategory, setFormCategory] = useState<EventCategory>('personal');
  const [formPriority, setFormPriority] = useState<EventPriority>('medium');
  const [formNotif, setFormNotif] = useState(true);

  // Active Calendar Month Navigation
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());

  // Get dynamic Material You theme styles
  const theme = THEME_PALETTES[themeSeed];

  // Prepare events for calendar indicators
  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduleEvent[]> = {};
    events.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [events]);

  // Open Create/Edit Sheet
  const handleOpenCreateSheet = (date: string = selectedDate) => {
    setEditingEvent(null);
    setFormTitle('');
    setFormDesc('');
    setFormDate(date);
    setFormStart('12:00');
    setFormEnd('13:00');
    setFormCategory('personal');
    setFormPriority('medium');
    setFormNotif(true);
    setIsFormOpen(true);
  };

  const handleOpenEditSheet = (event: ScheduleEvent) => {
    setEditingEvent(event);
    setFormTitle(event.title);
    setFormDesc(event.description || '');
    setFormDate(event.date);
    setFormStart(event.startTime);
    setFormEnd(event.endTime);
    setFormCategory(event.category);
    setFormPriority(event.priority);
    setFormNotif(event.notificationEnabled);
    setIsFormOpen(true);
  };

  // Handle Event Submit
  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const eventData: ScheduleEvent = {
      id: editingEvent ? editingEvent.id : `event-${Date.now()}`,
      title: formTitle,
      description: formDesc,
      date: formDate,
      startTime: formStart,
      endTime: formEnd,
      category: formCategory,
      priority: formPriority,
      color: CATEGORY_MAP[formCategory].rawColor,
      completed: editingEvent ? editingEvent.completed : false,
      notificationEnabled: formNotif,
    };

    if (editingEvent) {
      setEvents(prev => prev.map(evt => evt.id === editingEvent.id ? eventData : evt));
      onAddNotification(
        '일정 수정 완료',
        `"${formTitle}" 일정이 변경되었습니다.`,
        'CalendarDays',
        eventData.id
      );
    } else {
      setEvents(prev => [eventData, ...prev]);
      onAddNotification(
        '새 일정 추가됨',
        `"${formTitle}" 일정이 등록되었습니다.`,
        'Plus',
        eventData.id
      );
    }

    setIsFormOpen(false);
  };

  // Delete Event
  const handleDeleteEvent = (id: string, title: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
    onAddNotification(
      '일정 삭제됨',
      `"${title}" 일정이 제거되었습니다.`,
      'Trash2'
    );
  };

  // Toggle Event Completed
  const handleToggleCompleted = (id: string) => {
    setEvents(prev => prev.map(e => {
      if (e.id === id) {
        const nextStatus = !e.completed;
        if (nextStatus) {
          onAddNotification(
            '일정 완료 🎉',
            `"${e.title}" 일정을 완수했습니다! 수고하셨습니다.`,
            'CheckCircle2'
          );
        }
        return { ...e, completed: nextStatus };
      }
      return e;
    }));
  };

  // Reset database back to default mock data
  const handleResetEvents = () => {
    if (confirm('모든 일정을 초기화하고 샘플 일정으로 복구하시겠습니까?')) {
      setEvents(getInitialEvents());
      onAddNotification(
        '일정 초기화',
        '모든 일정이 기본 샘플 데이터로 복구되었습니다.',
        'RotateCcw'
      );
    }
  };

  // Filter events based on active filters & query
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'all' || e.category === selectedCategory;
      const matchesPriority = selectedPriority === 'all' || e.priority === selectedPriority;
      return matchesSearch && matchesCategory && matchesPriority;
    });
  }, [events, searchQuery, selectedCategory, selectedPriority]);

  // Selected Day's events
  const selectedDayEvents = useMemo(() => {
    return events.filter(e => e.date === selectedDate)
                 .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDate]);

  // Generate Calendar Grid Days
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    
    const startDay = firstDayOfMonth.getDay(); // 0 is Sunday, etc.
    const numDays = lastDayOfMonth.getDate();
    
    const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];
    
    // Add padded days from previous month
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dayNum = prevMonthLastDay - i;
      days.push({
        dateStr: `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`,
        dayNum,
        isCurrentMonth: false
      });
    }
    
    // Add current month days
    for (let i = 1; i <= numDays; i++) {
      days.push({
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`,
        dayNum: i,
        isCurrentMonth: true
      });
    }
    
    // Add padded days for next month to complete the 6-week grid (42 cells)
    const remainingCells = 42 - days.length;
    for (let i = 1; i <= remainingCells; i++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      days.push({
        dateStr: `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`,
        dayNum: i,
        isCurrentMonth: false
      });
    }
    
    return days;
  }, [calendarMonth]);

  const handlePrevMonth = () => {
    setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Insights Calculations
  const insights = useMemo(() => {
    const total = events.length;
    const completed = events.filter(e => e.completed).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const byCategory = { personal: 0, work: 0, study: 0, health: 0, family: 0 };
    const byPriority = { low: 0, medium: 0, high: 0 };
    
    events.forEach(e => {
      byCategory[e.category] = (byCategory[e.category] || 0) + 1;
      byPriority[e.priority] = (byPriority[e.priority] || 0) + 1;
    });

    return { total, completed, rate, byCategory, byPriority };
  }, [events]);

  return (
    <div className="h-full flex flex-col bg-[#F7F2FA] dark:bg-[#1C1B1F] text-zinc-900 dark:text-[#E6E1E5] overflow-hidden relative font-sans">
      
      {/* Dynamic Header */}
      <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between bg-white/90 dark:bg-[#1C1B1F]/95 backdrop-blur-md border-b border-[#CAC4D0]/30 dark:border-[#49454F]/30 shrink-0">
        <div>
          <span className={`text-[10px] font-black tracking-wider ${theme.primaryText} block uppercase`}>
            {activeTab === 'calendar' ? 'CALENDAR' : activeTab === 'agenda' ? 'AGENDA' : activeTab === 'insights' ? 'METRICS' : 'SETTINGS'}
          </span>
          <h1 className="text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
            {activeTab === 'calendar' && <><CalendarDays className="w-5 h-5 text-[#6750A4] dark:text-[#D0BCFF]" /> 캘린더 일정</>}
            {activeTab === 'agenda' && <><ListTodo className="w-5 h-5 text-[#6750A4] dark:text-[#D0BCFF]" /> 할 일 아젠다</>}
            {activeTab === 'insights' && <><BarChart3 className="w-5 h-5 text-[#6750A4] dark:text-[#D0BCFF]" /> 성과 및 통계</>}
            {activeTab === 'settings' && <><Sliders className="w-5 h-5 text-[#6750A4] dark:text-[#D0BCFF]" /> 앱 설정</>}
          </h1>
        </div>
        
        {/* Android Profile Accent */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onCloseApp}
            className="px-2.5 py-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
            title="홈 화면으로 나가기"
          >
            홈화면
          </button>
          <div className={`w-7.5 h-7.5 rounded-full ${theme.primary} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
            K
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: CALENDAR VIEW */}
          {activeTab === 'calendar' && (
            <motion.div
              key="calendar-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="p-3.5 space-y-3"
            >
              {/* Calendar Card */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 m3-shadow">
                {/* Month Selector */}
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-black text-zinc-950 dark:text-zinc-50">
                    {calendarMonth.getFullYear()}년 {calendarMonth.getMonth() + 1}월
                  </h2>
                  <div className="flex gap-0.5">
                    <button 
                      onClick={handlePrevMonth}
                      className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => setCalendarMonth(new Date())}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold hover:opacity-90 transition-opacity ${theme.accent}`}
                    >
                      오늘
                    </button>
                    <button 
                      onClick={handleNextMonth}
                      className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Week Header */}
                <div className="grid grid-cols-7 text-center mb-1 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  <div className="text-red-500">일</div>
                  <div>월</div>
                  <div>화</div>
                  <div>수</div>
                  <div>목</div>
                  <div>금</div>
                  <div className="text-[#6750A4] dark:text-[#D0BCFF]">토</div>
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                  {calendarDays.map((day, idx) => {
                    const isSel = day.dateStr === selectedDate;
                    const isTod = day.dateStr === getRelativeDateString(0);
                    const dayEvents = eventsByDate[day.dateStr] || [];
                    const hasEvents = dayEvents.length > 0;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(day.dateStr)}
                        className={`aspect-square flex flex-col items-center justify-between p-1 rounded-[16px] relative transition-all duration-150 ${
                          !day.isCurrentMonth ? 'opacity-30' : ''
                        } ${
                          isSel 
                            ? `${theme.primary} scale-105 shadow-sm z-10` 
                            : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/40'
                        }`}
                      >
                        {/* Selected day or today background outline */}
                        <div className={`w-5.5 h-5.5 flex items-center justify-center rounded-full font-bold ${
                          isTod && !isSel 
                            ? `bg-zinc-100 dark:bg-zinc-800 ring-2 ${theme.ring} ${theme.primaryText}` 
                            : ''
                        }`}>
                          {day.dayNum}
                        </div>

                        {/* Dot Indicators */}
                        <div className="flex gap-0.5 justify-center mt-0.5 h-1 w-full">
                          {hasEvents && dayEvents.slice(0, 3).map((evt, eIdx) => (
                            <span 
                              key={eIdx} 
                              className={`w-1 h-1 rounded-full ${
                                isSel ? 'bg-white' : ''
                              }`}
                              style={{ backgroundColor: isSel ? undefined : evt.color }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Day's Event List Header */}
              <div className="flex items-center justify-between pt-2">
                <h3 className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                  {formatKoreanDate(selectedDate)} 일정
                </h3>
                <button 
                  onClick={() => handleOpenCreateSheet(selectedDate)}
                  className={`text-xs font-bold flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors ${theme.accent}`}
                >
                  <Plus className="w-3 h-3" /> 새 일정 추가
                </button>
              </div>

              {/* Day's Schedule Cards */}
              <div className="space-y-2">
                {selectedDayEvents.length === 0 ? (
                  <div className="bg-white/40 dark:bg-zinc-900/30 rounded-[24px] p-6 text-center border border-dashed border-[#CAC4D0]/50 dark:border-[#49454F]/50">
                    <p className="text-zinc-400 dark:text-zinc-500 text-xs font-semibold">해당 일에 등록된 일정이 없습니다.</p>
                    <button 
                      onClick={() => handleOpenCreateSheet(selectedDate)}
                      className={`mt-1.5 text-xs font-black ${theme.primaryText} hover:underline`}
                    >
                      첫 일정을 등록해 보세요!
                    </button>
                  </div>
                ) : (
                  selectedDayEvents.map(evt => (
                    <motion.div
                      layoutId={`event-${evt.id}`}
                      key={evt.id}
                      className="bg-white dark:bg-[#1D1B20] rounded-[20px] p-3 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 flex gap-2.5 group relative overflow-hidden"
                    >
                      {/* Left Category Accent Line */}
                      <div 
                        className="w-1 rounded-full shrink-0" 
                        style={{ backgroundColor: evt.color }}
                      />

                      {/* Main Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                            evt.completed ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500' : CATEGORY_MAP[evt.category].color + ' text-white'
                          }`}>
                            {CATEGORY_MAP[evt.category].label}
                          </span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_MAP[evt.priority].color}`}>
                            {PRIORITY_MAP[evt.priority].label}
                          </span>
                        </div>

                        <h4 className={`text-xs font-black tracking-tight truncate ${
                          evt.completed ? 'line-through text-zinc-400 dark:text-zinc-500' : 'text-zinc-900 dark:text-zinc-50'
                        }`}>
                          {evt.title}
                        </h4>

                        {evt.description && (
                          <p className={`text-[11px] mt-0.5 leading-relaxed ${
                            evt.completed ? 'text-zinc-400/80 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'
                          }`}>
                            {evt.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-2 text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {evt.startTime} - {evt.endTime}
                          </span>
                          {evt.notificationEnabled ? (
                            <span className={`flex items-center gap-0.5 ${theme.primaryText}`}>
                              <Bell className="w-3 h-3" /> 알림 설정됨
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5 text-zinc-400">
                              <BellOff className="w-3 h-3" /> 알림 없음
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Checkbox / Action Bar */}
                      <div className="flex flex-col justify-between items-end gap-1.5 shrink-0">
                        {/* Circular Checkbox */}
                        <button
                          onClick={() => handleToggleCompleted(evt.id)}
                          className={`w-5.5 h-5.5 rounded-full border-2 flex items-center justify-center transition-all ${
                            evt.completed 
                              ? 'bg-emerald-500 border-emerald-500 text-white' 
                              : `border-zinc-200 dark:border-zinc-700 hover:${theme.border}`
                          }`}
                        >
                          {evt.completed && <Check className="w-4 h-4 stroke-[3]" />}
                        </button>

                        {/* Action Buttons */}
                        <div className="flex gap-0.5">
                          <button
                            onClick={() => handleOpenEditSheet(evt)}
                            className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(evt.id, evt.title)}
                            className="p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-950/20 text-zinc-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 2: AGENDA LIST VIEW */}
          {activeTab === 'agenda' && (
            <motion.div
              key="agenda-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="p-3.5 space-y-3"
            >
              {/* Search & Filter Bar */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-2.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 space-y-2.5 m3-shadow">
                {/* Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    placeholder="일정 검색 (제목, 설명)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-1.5 bg-slate-50 dark:bg-zinc-850 border-none rounded-[16px] text-xs focus:outline-none focus:ring-2 focus:ring-[#6750A4] dark:text-white placeholder-zinc-400 font-medium"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2 p-0.5 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-500 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Category Filters */}
                <div className="overflow-x-auto scrollbar-hide py-0.5 flex gap-1">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1 rounded-full text-[10px] font-black whitespace-nowrap transition-all ${
                      selectedCategory === 'all' 
                        ? `${theme.primary} shadow-sm` 
                        : 'bg-slate-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    전체 카테고리
                  </button>
                  {(Object.keys(CATEGORY_MAP) as EventCategory[]).map(catKey => {
                    const active = selectedCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        onClick={() => setSelectedCategory(catKey)}
                        className={`px-3 py-1 rounded-full text-[10px] font-black whitespace-nowrap transition-all flex items-center gap-1 ${
                          active 
                            ? `${theme.primary} shadow-sm` 
                            : 'bg-slate-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_MAP[catKey].color}`} />
                        {CATEGORY_MAP[catKey].label}
                      </button>
                    );
                  })}
                </div>

                {/* Priority Filter */}
                <div className="flex gap-1.5 text-[10px] items-center">
                  <span className="text-zinc-400 font-extrabold pr-0.5">중요도:</span>
                  <button
                    onClick={() => setSelectedPriority('all')}
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      selectedPriority === 'all'
                        ? `bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 ring-1 ${theme.ring}`
                        : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400'
                    }`}
                  >
                    전체
                  </button>
                  {(['low', 'medium', 'high'] as EventPriority[]).map(prio => (
                    <button
                      key={prio}
                      onClick={() => setSelectedPriority(prio)}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        selectedPriority === prio
                          ? `${theme.accent} font-black ring-1 ${theme.ring}`
                          : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400'
                      }`}
                    >
                      {PRIORITY_MAP[prio].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Agenda Event Cards List */}
              <div className="space-y-2">
                {filteredEvents.length === 0 ? (
                  <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-8 text-center border border-[#CAC4D0]/30 dark:border-[#49454F]/30 m3-shadow">
                    <AlertCircle className="w-6 h-6 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                    <p className="text-zinc-500 dark:text-zinc-400 text-xs font-bold">검색 조건에 맞는 일정이 없습니다.</p>
                    <p className="text-zinc-400 dark:text-zinc-500 text-[10px] mt-0.5">필터를 변경하거나 새 일정을 등록해 보세요.</p>
                  </div>
                ) : (
                  filteredEvents.map(evt => (
                    <div
                      key={evt.id}
                      className="bg-white dark:bg-[#1D1B20] rounded-[20px] p-3 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 flex gap-2.5 relative overflow-hidden group hover:shadow-md transition-shadow duration-150 m3-shadow"
                    >
                      {/* Colored Indicator Bar */}
                      <div 
                        className="w-1 rounded-full shrink-0" 
                        style={{ backgroundColor: evt.color }}
                      />

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* Top Line Meta */}
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              evt.completed ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800' : CATEGORY_MAP[evt.category].color + ' text-white'
                            }`}>
                              {CATEGORY_MAP[evt.category].label}
                            </span>
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_MAP[evt.priority].color}`}>
                              {PRIORITY_MAP[evt.priority].label}
                            </span>
                          </div>
                          
                          {/* Calendar Date Label */}
                          <span className={`text-[9px] font-black ${theme.accent} px-2 py-0.5 rounded-full`}>
                            {formatKoreanDate(evt.date)}
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className={`text-xs font-black tracking-tight truncate ${
                          evt.completed ? 'line-through text-zinc-400 dark:text-zinc-500' : 'text-zinc-900 dark:text-zinc-50'
                        }`}>
                          {evt.title}
                        </h4>

                        {/* Description */}
                        {evt.description && (
                          <p className={`text-[11px] mt-0.5 leading-relaxed ${
                            evt.completed ? 'text-zinc-400/80 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'
                          }`}>
                            {evt.description}
                          </p>
                        )}

                        {/* Time & Notif Info */}
                        <div className="flex items-center gap-3 mt-2 text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {evt.startTime} - {evt.endTime}
                          </span>
                          {evt.notificationEnabled ? (
                            <span className={`flex items-center gap-0.5 ${theme.primaryText}`}>
                              <Bell className="w-3 h-3" /> 알림 켜짐
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5 text-zinc-400">
                              <BellOff className="w-3 h-3" /> 알림 꺼짐
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Complete Checkbox & Actions */}
                      <div className="flex flex-col justify-between items-end shrink-0 gap-1.5">
                        {/* Circular Checkbox */}
                        <button
                          onClick={() => handleToggleCompleted(evt.id)}
                          className={`w-5.5 h-5.5 rounded-full border-2 flex items-center justify-center transition-all ${
                            evt.completed 
                              ? 'bg-emerald-500 border-emerald-500 text-white' 
                              : `border-zinc-200 dark:border-zinc-700 hover:${theme.border}`
                          }`}
                        >
                          {evt.completed && <Check className="w-4 h-4 stroke-[3]" />}
                        </button>

                        {/* Actions */}
                        <div className="flex gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleOpenEditSheet(evt)}
                            className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(evt.id, evt.title)}
                            className="p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-950/20 text-zinc-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 3: INSIGHTS / ANALYTICS */}
          {activeTab === 'insights' && (
            <motion.div
              key="insights-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="p-3.5 space-y-3"
            >
              {/* Top Row: Total & Completion Metrics */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 m3-shadow">
                  <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 block">전체 일정 수</span>
                  <div className="text-xl font-black text-zinc-900 dark:text-zinc-50 mt-0.5">{insights.total}개</div>
                  <p className="text-[9px] text-zinc-400 mt-0.5 leading-relaxed">지난주 대비 완료 예정 및 누적 일정</p>
                </div>

                <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 flex flex-col justify-between m3-shadow">
                  <div>
                    <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 block">일정 완료율</span>
                    <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{insights.rate}%</div>
                  </div>
                  {/* Miniature progress bar */}
                  <div className="w-full bg-slate-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-1.5">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${insights.rate}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* High-Fidelity Interactive Circular Chart */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-4 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 flex flex-col items-center m3-shadow">
                <h3 className="text-xs font-black text-zinc-800 dark:text-zinc-200 self-start mb-3">
                  달성 스탯 & 아크 게이지
                </h3>

                <div className="relative w-32 h-32 flex items-center justify-center">
                  {/* SVG Arc Progress */}
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="50"
                      className="stroke-zinc-100 dark:stroke-zinc-800 fill-none"
                      strokeWidth="8"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="50"
                      fill="none"
                      stroke={theme.raw}
                      className="transition-all duration-1000 ease-out"
                      strokeWidth="8"
                      strokeDasharray={314.16}
                      strokeDashoffset={314.16 - (314.16 * insights.rate) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-zinc-900 dark:text-white">
                      {insights.completed}/{insights.total}
                    </span>
                    <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest">
                      완료 일수
                    </span>
                  </div>
                </div>

                <p className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 text-center mt-3 max-w-[200px]">
                  {insights.rate >= 80 
                    ? '오늘 스케줄이 완벽해요! 기분 좋은 하루를 유지하세요.' 
                    : insights.rate >= 50 
                      ? '절반 이상 해냈어요! 조금만 더 힘을 내보세요.' 
                      : '차근차근 하나씩 클리어해 보세요.'}
                </p>
              </div>

              {/* Categorical Distribution Progress Bars */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 space-y-3 m3-shadow">
                <h3 className="text-xs font-black text-zinc-800 dark:text-zinc-200">
                  카테고리 분포
                </h3>

                <div className="space-y-2.5">
                  {(Object.keys(CATEGORY_MAP) as EventCategory[]).map(catKey => {
                    const count = insights.byCategory[catKey] || 0;
                    const percentage = insights.total > 0 ? Math.round((count / insights.total) * 100) : 0;
                    const cat = CATEGORY_MAP[catKey];

                    return (
                      <div key={catKey} className="space-y-0.5">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                            <span className={`w-2 h-2 rounded-full ${cat.color}`} />
                            {cat.label}
                          </span>
                          <span className="text-zinc-400">{count}개 ({percentage}%)</span>
                        </div>
                        {/* Progress Line */}
                        <div className="w-full bg-slate-50 dark:bg-zinc-800/85 h-2 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className={`h-full rounded-full ${cat.color}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Priority Breakdown Card */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 space-y-2.5 m3-shadow">
                <h3 className="text-xs font-black text-zinc-800 dark:text-zinc-200">
                  우선순위 중요도 비율
                </h3>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {(['low', 'medium', 'high'] as EventPriority[]).map(prio => {
                    const count = insights.byPriority[prio] || 0;
                    return (
                      <div key={prio} className="bg-slate-50 dark:bg-zinc-850 rounded-[16px] p-2">
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full inline-block mb-1 ${PRIORITY_MAP[prio].color}`}>
                          {PRIORITY_MAP[prio].label}
                        </span>
                        <div className="text-base font-black text-zinc-900 dark:text-zinc-100">{count}</div>
                        <span className="text-[8px] font-bold text-zinc-400">일정 수</span>
                      </div>
                    );
                  })}
                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 4: APP SETTINGS */}
          {activeTab === 'settings' && (
            <motion.div
              key="settings-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="p-3.5 space-y-3"
            >
              {/* Material You Seed Palette Customizer */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 space-y-2.5 m3-shadow">
                <h3 className="text-xs font-black text-zinc-800 dark:text-zinc-200">
                  🎨 Material You 테마 색상 (Dynamic Theme)
                </h3>
                <p className="text-[10px] text-zinc-400 font-medium">
                  선택한 시드 색상에 따라 시스템 전반의 핵심 UI 테마 톤이 유기적으로 자동 조율됩니다.
                </p>

                <div className="grid grid-cols-3 gap-1.5 pt-1.5">
                  {(Object.keys(THEME_PALETTES) as AndroidThemeSeed[]).map(seed => {
                    const isSel = themeSeed === seed;
                    const pal = THEME_PALETTES[seed];
                    return (
                      <button
                        key={seed}
                        onClick={() => setThemeSeed(seed)}
                        className={`py-2 px-1 rounded-[16px] border flex flex-col items-center gap-1 transition-all text-[10px] font-black uppercase ${
                          isSel 
                            ? `border-[#6750A4] dark:border-[#D0BCFF] ${pal.accent} ${pal.primaryText} ring-2 ring-indigo-500/10` 
                            : 'border-zinc-100 dark:border-zinc-800 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 text-zinc-500'
                        }`}
                      >
                        <span 
                          className="w-4 h-4 rounded-full inline-block border border-black/10" 
                          style={{ backgroundColor: pal.raw }}
                        />
                        {seed}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Preferences */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 divide-y divide-[#CAC4D0]/20 dark:divide-[#49454F]/20 m3-shadow">
                <div className="flex items-center justify-between py-2.5">
                  <div>
                    <h4 className="text-xs font-black text-zinc-900 dark:text-zinc-50">다크 모드 (Night mode)</h4>
                    <p className="text-[9px] text-zinc-400 font-medium">안드로이드 시스템 환경을 다크 모드로 설정</p>
                  </div>
                  <button
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className={`w-10 h-5.5 rounded-full p-0.5 transition-colors relative ${
                      isDarkMode ? 'bg-[#6750A4] dark:bg-[#D0BCFF]' : 'bg-zinc-200 dark:bg-zinc-700'
                    }`}
                  >
                    <div className={`w-4.5 h-4.5 rounded-full bg-white shadow-sm transform transition-transform ${
                      isDarkMode ? 'translate-x-4.5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <div>
                    <h4 className="text-xs font-black text-zinc-900 dark:text-zinc-50">알림 시뮬레이션</h4>
                    <p className="text-[9px] text-zinc-400 font-medium">일정 알림 발생 시 모의 안드로이드 배너 출력</p>
                  </div>
                  <span className={`text-[9px] ${theme.accent} font-black px-2.5 py-0.5 rounded-full`}>
                    상시 켜짐
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <div>
                    <h4 className="text-xs font-black text-zinc-900 dark:text-zinc-50">24시간 형식 사용</h4>
                    <p className="text-[9px] text-zinc-400 font-medium">시간 형식을 12시간제 대신 24시간제로 노출</p>
                  </div>
                  <span className="text-[10px] font-bold text-zinc-400">오후 12:00</span>
                </div>
              </div>

              {/* Data Reset & Recovery Actions */}
              <div className="bg-white dark:bg-[#1D1B20] rounded-[24px] p-3.5 shadow-sm border border-[#CAC4D0]/30 dark:border-[#49454F]/30 space-y-2.5 m3-shadow">
                <h4 className="text-xs font-black text-red-500">위험 구역 (Danger Zone)</h4>
                <p className="text-[9px] text-zinc-400 font-medium">데이터가 영구 손실되거나 샘플 상태로 돌아갑니다.</p>

                <div className="pt-0.5 flex gap-2">
                  <button
                    onClick={handleResetEvents}
                    className="w-full text-xs font-black py-2 px-4 rounded-[16px] bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors border border-red-100 dark:border-red-900/50 flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> 전체 일정 샘플 복구
                  </button>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Floating Action Button (FAB) (Only on calendar/agenda tabs) */}
      {(activeTab === 'calendar' || activeTab === 'agenda') && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleOpenCreateSheet()}
          className={`absolute bottom-20 right-5 w-12 h-12 rounded-[16px] flex items-center justify-center shadow-lg text-white z-20 ${theme.primary}`}
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      )}

      {/* BOTTOM NAVIGATION TAB BAR */}
      <nav className="absolute bottom-0 left-0 right-0 h-16 bg-white/95 dark:bg-[#1D1B20]/95 backdrop-blur-md border-t border-[#CAC4D0]/30 dark:border-[#49454F]/30 flex items-center justify-around px-2 z-10">
        {[
          { id: 'calendar', label: '캘린더', icon: CalendarIcon },
          { id: 'agenda', label: '할일 목록', icon: ListTodo },
          { id: 'insights', label: '성과분석', icon: BarChart3 },
          { id: 'settings', label: '앱 설정', icon: Sliders }
        ].map(tab => {
          const isAct = activeTab === tab.id;
          const IconComp = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AndroidActiveTab)}
              className="flex flex-col items-center justify-center py-1 w-16 relative"
            >
              {/* Highlight Pill for Active Tab */}
              <div className="h-8 w-12 flex items-center justify-center relative">
                {isAct && (
                  <motion.div 
                    layoutId="active-pill"
                    className={`absolute inset-0 rounded-full ${theme.accent}`}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  />
                )}
                <IconComp className={`w-5 h-5 z-10 transition-colors duration-150 ${
                  isAct ? theme.primaryText : 'text-zinc-400 dark:text-zinc-500'
                }`} />
              </div>
              <span className={`text-[10px] mt-1.5 font-bold transition-colors ${
                isAct ? 'text-zinc-900 dark:text-zinc-200' : 'text-zinc-400 dark:text-zinc-500'
              }`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* CREATE / EDIT BOTTOM SHEET MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            {/* Sheet Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-black z-40"
            />

            {/* Bottom Sheet Slider */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="absolute bottom-0 left-0 right-0 max-h-[85%] bg-white dark:bg-zinc-900 rounded-t-[32px] shadow-2xl border-t border-zinc-100 dark:border-zinc-800 z-50 overflow-y-auto flex flex-col"
            >
              {/* Pill Grab Handle */}
              <div className="w-12 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto my-3 shrink-0" />

              {/* Sheet Header */}
              <div className="px-5 pb-3 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  {editingEvent ? '일정 수정하기' : '새 일정 등록'}
                </h3>
                <button 
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <X className="w-4 h-4 text-zinc-500" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveEvent} className="p-5 space-y-4 flex-1">
                {/* Title Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">일정 제목</label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    placeholder="제목을 입력하세요 (예: 회의, 헬스...)"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white placeholder-zinc-400"
                  />
                </div>

                {/* Description Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">설명 (메모)</label>
                  <textarea
                    rows={2.5}
                    placeholder="상세 내용을 입력하세요..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white placeholder-zinc-400 resize-none"
                  />
                </div>

                {/* Date Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">날짜 선택</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>

                {/* Time Pickers Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">시작 시간</label>
                    <input
                      type="time"
                      required
                      value={formStart}
                      onChange={(e) => setFormStart(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">종료 시간</label>
                    <input
                      type="time"
                      required
                      value={formEnd}
                      onChange={(e) => setFormEnd(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>
                </div>

                {/* Category Selection Chips */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">카테고리</label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(CATEGORY_MAP) as EventCategory[]).map(catKey => {
                      const active = formCategory === catKey;
                      const cat = CATEGORY_MAP[catKey];
                      return (
                        <button
                          key={catKey}
                          type="button"
                          onClick={() => setFormCategory(catKey)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            active 
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black shadow-sm ring-2 ring-indigo-500/20' 
                              : 'bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${cat.color}`} />
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Priority Selector Tabs */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 block uppercase">우선순위 중요도</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'medium', 'high'] as EventPriority[]).map(prio => {
                      const active = formPriority === prio;
                      return (
                        <button
                          key={prio}
                          type="button"
                          onClick={() => setFormPriority(prio)}
                          className={`py-2 px-1 rounded-2xl border text-xs font-bold transition-all ${
                            active 
                              ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/20' 
                              : 'border-zinc-100 dark:border-zinc-800 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          {PRIORITY_MAP[prio].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Notification Toggle */}
                <div className="flex items-center justify-between py-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div>
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">일정 시작 알림</span>
                    <p className="text-[10px] text-zinc-400">시작 시간 정각에 알림 배너를 노출합니다.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormNotif(!formNotif)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors relative ${
                      formNotif ? 'bg-indigo-500' : 'bg-zinc-200 dark:bg-zinc-700'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                      formNotif ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Submit Action Block */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className={`w-full py-3 rounded-2xl text-sm font-bold shadow-md shadow-indigo-500/10 ${theme.primary}`}
                  >
                    {editingEvent ? '수정 완료' : '일정 저장'}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
