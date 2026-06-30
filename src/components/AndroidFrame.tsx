import React, { useState, useEffect, useRef } from 'react';
import { 
  Wifi, 
  Battery, 
  Signal, 
  Search, 
  Settings, 
  Camera, 
  Volume2, 
  VolumeX, 
  Moon, 
  Sun, 
  ChevronDown, 
  Bell, 
  RotateCcw, 
  Info,
  CalendarDays,
  Play,
  Maximize2,
  Trash2,
  Lock,
  Unlock,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ScheduleEvent, AndroidNotification, AndroidSettings, AndroidScreen, AndroidActiveTab, AndroidThemeSeed } from '../types';
import { WALLPAPERS, THEME_PALETTES, isToday, formatKoreanDate, getRelativeDateString } from '../utils';
import SchedulerApp from './SchedulerApp';

interface AndroidFrameProps {
  initialEvents: ScheduleEvent[];
}

export default function AndroidFrame({ initialEvents }: AndroidFrameProps) {
  // App States
  const [events, setEvents] = useState<ScheduleEvent[]>(initialEvents);
  const [activeTab, setActiveTab] = useState<AndroidActiveTab>('calendar');
  const [currentScreen, setCurrentScreen] = useState<AndroidScreen>('home');
  const [activeApp, setActiveApp] = useState<'scheduler' | 'camera' | 'settings' | null>(null);

  // System Settings
  const [settings, setSettings] = useState<AndroidSettings>({
    themeSeed: 'm3',
    isDarkMode: false,
    wallpaperIndex: 0,
    use24Hour: false,
    systemVolume: 75,
    doNotDisturb: false
  });

  // UI States
  const [isNotificationShadeOpen, setIsNotificationShadeOpen] = useState(false);
  const [notifications, setNotifications] = useState<AndroidNotification[]>([
    {
      id: 'sys-welcome',
      title: '🤖 안드로이드 시스템 알림',
      message: '일정 관리 앱에 오신 것을 환영합니다! 상단 바를 내리면 퀵 세팅을 제어할 수 있습니다.',
      time: '방금 전',
      appName: 'System',
      icon: 'Settings'
    },
    {
      id: 'sys-tips',
      title: '💡 꿀팁: 홈 화면 위젯',
      message: '홈 화면으로 나가서 오늘 일정을 볼 수 있는 캘린더 아젠다 위젯을 확인해보세요.',
      time: '1분 전',
      appName: 'Tip',
      icon: 'Info'
    }
  ]);

  const [headsUpNotif, setHeadsUpNotif] = useState<AndroidNotification | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('00:00');
  const [currentDateString, setCurrentDateString] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Physical buttons state
  const [showVolumeHUD, setShowVolumeHUD] = useState(false);
  const [isScreenOn, setIsScreenOn] = useState(true);
  const volumeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Camera App State
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Live clock synchronization
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      
      let timeStr = '';
      if (settings.use24Hour) {
        timeStr = `${String(hours).padStart(2, '0')}:${minutes}`;
      } else {
        const ampm = hours >= 12 ? '오후' : '오전';
        hours = hours % 12;
        hours = hours ? hours : 12; // the hour '0' should be '12'
        timeStr = `${ampm} ${hours}:${minutes}`;
      }
      setCurrentTime(timeStr);

      // Date string
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      const month = now.getMonth() + 1;
      const date = now.getDate();
      const day = days[now.getDay()];
      setCurrentDateString(`${month}월 ${date}일 (${day})`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [settings.use24Hour]);

  // Check scheduled events real-time to trigger Notifications
  useEffect(() => {
    const checkEvents = () => {
      if (settings.doNotDisturb) return;

      const now = new Date();
      const curHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const curDateStr = getRelativeDateString(0);

      // Find an event that starts right now, has notifications enabled, and hasn't fired yet
      const activeEvent = events.find(e => 
        e.date === curDateStr && 
        e.startTime === curHourMin && 
        e.notificationEnabled && 
        !e.notificationFired &&
        !e.completed
      );

      if (activeEvent) {
        // Mark event as notification fired
        setEvents(prev => prev.map(evt => evt.id === activeEvent.id ? { ...evt, notificationFired: true } : evt));

        // Create notification
        const newNotif: AndroidNotification = {
          id: `fired-${Date.now()}`,
          title: `🔔 일정 알림: ${activeEvent.title}`,
          message: `${activeEvent.startTime}에 시작되는 일정이 있습니다. (${activeEvent.description || '내용 없음'})`,
          time: '방금 전',
          appName: '일정 관리',
          icon: 'CalendarDays',
          eventId: activeEvent.id
        };

        // Trigger heads-up notification and add to shade
        setHeadsUpNotif(newNotif);
        setNotifications(prev => [newNotif, ...prev]);

        // Autodismiss heads-up notification after 5 seconds
        setTimeout(() => {
          setHeadsUpNotif(null);
        }, 5000);
      }
    };

    const interval = setInterval(checkEvents, 8000); // Check every 8 seconds
    return () => clearInterval(interval);
  }, [events, settings.doNotDisturb]);

  // Handle System Volume click / HUD
  const handleVolumeChange = (increase: boolean) => {
    if (!isScreenOn) return;
    setSettings(prev => {
      const delta = increase ? 10 : -10;
      const nextVol = Math.max(0, Math.min(100, prev.systemVolume + delta));
      return { ...prev, systemVolume: nextVol };
    });
    
    setShowVolumeHUD(true);
    if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current);
    volumeTimerRef.current = setTimeout(() => {
      setShowVolumeHUD(false);
    }, 2000);
  };

  // Add system notifications dynamically from ScheduleApp actions
  const addNotification = (title: string, message: string, icon: string, eventId?: string) => {
    const newNotif: AndroidNotification = {
      id: `act-${Date.now()}`,
      title,
      message,
      time: '방금 전',
      appName: '일정 관리',
      icon,
      eventId
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  // Turn screen on/off
  const togglePower = () => {
    setIsScreenOn(prev => !prev);
    // If turning off, reset app states to locked or home
    if (isScreenOn) {
      setCurrentScreen('lock');
      setActiveApp(null);
      stopCamera();
    }
  };

  // Mock Camera Logic
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.log('Camera permission denied or not available. Using visual fallback simulator.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const handleLaunchApp = (app: 'scheduler' | 'camera' | 'settings') => {
    if (!isScreenOn) return;
    if (app === 'scheduler') {
      setActiveApp('scheduler');
      setCurrentScreen('app');
    } else if (app === 'camera') {
      setActiveApp('camera');
      setCurrentScreen('app');
      startCamera();
    } else if (app === 'settings') {
      setActiveApp('scheduler');
      setCurrentScreen('app');
      setActiveTab('settings');
    }
  };

  const handleGoHome = () => {
    if (!isScreenOn) return;
    stopCamera();
    setActiveApp(null);
    setCurrentScreen('home');
    setIsNotificationShadeOpen(false);
  };

  // Today's events to show in Home Agenda Widget
  const todayEvents = events.filter(e => isToday(e.date) && !e.completed)
                            .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Cycle Dynamic Wallpaper index
  const nextWallpaper = () => {
    setSettings(prev => ({
      ...prev,
      wallpaperIndex: (prev.wallpaperIndex + 1) % WALLPAPERS.length
    }));
    addNotification('🎨 배경화면 변경', '안드로이드 시스템 테마의 벽지가 변경되었습니다.', 'Settings');
  };

  // Test Notification Trigger
  const triggerTestNotification = () => {
    const randomTopics = [
      { t: '💡 아이디어 회의 리마인더', d: '회의 시작 10분 전입니다! 진행 세션 노트를 점검해 보세요.' },
      { t: '🏋️‍♂️ 일일 유산소 피트니스 타임', d: '목표 달성을 위해 야외 조깅 또는 가벼운 홈트를 진행하세요.' },
      { t: '💊 매일 8잔 물 마시기 권장', d: '체내 수분 보충을 위해 시원한 물 한 잔을 마셔보세요!' }
    ];
    const picked = randomTopics[Math.floor(Math.random() * randomTopics.length)];

    const testNotif: AndroidNotification = {
      id: `test-${Date.now()}`,
      title: picked.t,
      message: picked.d,
      time: '방금 전',
      appName: '알림 테스트',
      icon: 'Bell'
    };

    setHeadsUpNotif(testNotif);
    setNotifications(prev => [testNotif, ...prev]);

    setTimeout(() => {
      setHeadsUpNotif(null);
    }, 5000);
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const theme = THEME_PALETTES[settings.themeSeed];

  return (
    <div className="w-full min-h-[92vh] flex items-center justify-center p-4 bg-slate-100 dark:bg-zinc-900 overflow-y-auto">
      
      {/* 1. PHYSICAL PHONE FRAME CONTAINER */}
      <div className="relative w-[390px] h-[780px] bg-black rounded-[52px] shadow-2xl border-[11px] border-zinc-950 flex flex-col overflow-hidden select-none">
        
        {/* Dynamic Screen Blackout Overlay when Screen is OFF */}
        {!isScreenOn && (
          <div 
            onClick={togglePower}
            className="absolute inset-0 bg-zinc-950 z-50 flex flex-col items-center justify-center cursor-pointer"
          >
            <Lock className="w-8 h-8 text-zinc-800 mb-2 animate-pulse" />
            <span className="text-[10px] text-zinc-700 tracking-wider">전원 버튼 또는 화면 클릭으로 켜기</span>
          </div>
        )}

        {/* Dynamic Simulated Screen Brightness Filter overlay */}
        <div 
          className="absolute inset-0 bg-black pointer-events-none z-[60] mix-blend-multiply"
          style={{ opacity: Math.max(0, 0.4 - (settings.systemVolume / 200)) }} // linked volume to brightness roughly for simulation fun!
        />

        {/* PHYSICAL SPEAKER & CAMERA PUNCH HOLE (DYNAMIC ISLAND EFFECT) */}
        <div className="absolute top-0 left-0 right-0 h-11 flex justify-center items-center pointer-events-none z-50">
          {/* Bezel speaker notch */}
          <div className="w-20 h-1 bg-zinc-900 rounded-full absolute top-1.5" />
          
          {/* Punch-hole Camera */}
          <div className="w-5.5 h-5.5 rounded-full bg-zinc-950 border border-zinc-900 flex items-center justify-center relative mt-2 pointer-events-auto">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-950/80 animate-pulse absolute" />
          </div>
        </div>

        {/* HEADS-UP ANDROID BANNER NOTIFICATION OVERLAY */}
        <AnimatePresence>
          {headsUpNotif && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 14, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              transition={{ type: 'spring', damping: 15, stiffness: 180 }}
              onClick={() => {
                setHeadsUpNotif(null);
                handleLaunchApp('scheduler');
                if (headsUpNotif.eventId) {
                  setActiveTab('calendar');
                }
              }}
              className="absolute left-3.5 right-3.5 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-3xl p-4 shadow-xl border border-zinc-200/50 dark:border-zinc-800/80 flex gap-3 z-[100] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-extrabold ${theme.primaryText} uppercase tracking-widest`}>{headsUpNotif.appName}</span>
                  <span className="text-[9px] text-zinc-400 font-medium">방금 전</span>
                </div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white truncate">{headsUpNotif.title}</h4>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">{headsUpNotif.message}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. LIVE SCREEN CANVAS - WALLPAPER WALL */}
        <div className={`flex-1 relative flex flex-col bg-gradient-to-b ${WALLPAPERS[settings.wallpaperIndex]} overflow-hidden`}>
          
          {/* ANDROID STATUS BAR (TOP STATUS PANEL) */}
          <div 
            onClick={() => setIsNotificationShadeOpen(true)}
            className="h-11 px-6 flex items-end justify-between text-white font-bold text-xs pb-1 bg-gradient-to-b from-black/20 to-transparent shrink-0 z-30 cursor-pointer"
          >
            {/* Left Status: Clock */}
            <span className="tracking-tight">{currentTime.replace(/오전|오후/, '').trim()}</span>

            {/* Right Icons: Wifi, Signal, Battery */}
            <div className="flex items-center gap-1.5 opacity-90 text-[10px]">
              {settings.doNotDisturb && <Moon className="w-3.5 h-3.5 text-zinc-300 stroke-[2.5]" />}
              <Signal className="w-3.5 h-3.5" />
              <Wifi className="w-3.5 h-3.5" />
              <div className="flex items-center gap-0.5">
                <Battery className="w-4 h-4 rotate-90 scale-90 translate-x-0.5" />
                <span className="font-extrabold text-[9px] tracking-tighter">88%</span>
              </div>
            </div>
          </div>

          {/* SCREEN CONTENT CONDITIONAL ROUTING */}
          <div className="flex-1 overflow-hidden relative flex flex-col">
            <AnimatePresence mode="wait">

              {/* LOCK SCREEN VIEW */}
              {currentScreen === 'lock' && (
                <motion.div
                  key="lock-screen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-between p-6 bg-black/40 backdrop-blur-sm text-white z-20"
                >
                  {/* Lock Screen Clock */}
                  <div className="text-center pt-10 space-y-2">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-300">
                      {currentDateString}
                    </span>
                    <h1 className="text-6xl font-black tracking-tighter mt-1">
                      {currentTime.replace(/오전|오후/, '').trim()}
                    </h1>
                    <span className="text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> 화면이 잠겨 있습니다
                    </span>
                  </div>

                  {/* Lock Screen Agenda Preview Widget */}
                  <div className="bg-white/10 backdrop-blur-md rounded-3xl p-4 border border-white/10 space-y-2.5">
                    <h3 className="text-xs font-bold text-zinc-200">오늘 남은 일정 ({todayEvents.length})</h3>
                    {todayEvents.slice(0, 2).map(e => (
                      <div key={e.id} className="flex justify-between items-center text-xs">
                        <span className="font-bold truncate max-w-[180px]">{e.title}</span>
                        <span className="text-zinc-300 text-[10px] font-semibold">{e.startTime}</span>
                      </div>
                    ))}
                    {todayEvents.length === 0 && (
                      <p className="text-zinc-300/80 text-xs">오늘 잡힌 고유한 예정 일정이 없습니다.</p>
                    )}
                  </div>

                  {/* Swipe / Action Unlock bar */}
                  <button
                    onClick={() => setCurrentScreen('home')}
                    className="w-full py-4 rounded-3xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold text-sm tracking-wide transition-all border border-white/10 flex items-center justify-center gap-2 animate-bounce"
                  >
                    <Unlock className="w-4.5 h-4.5" /> 터치하여 잠금 해제
                  </button>
                </motion.div>
              )}

              {/* HOME SCREEN VIEW */}
              {currentScreen === 'home' && (
                <motion.div
                  key="home-screen"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-0 p-6 flex flex-col justify-between z-10"
                >
                  {/* TOP ROW: CLOCK WIDGET */}
                  <div className="space-y-6 pt-2">
                    {/* Material Digital Clock Widget */}
                    <div className="bg-white/10 backdrop-blur-md rounded-[32px] p-5 text-white border border-white/15 flex justify-between items-center shadow-lg">
                      <div>
                        <span className="text-[10px] font-bold text-indigo-200 tracking-wider block uppercase">Pixel Clock</span>
                        <h2 className="text-3xl font-extrabold tracking-tight mt-0.5">{currentTime.replace(/오전|오후/, '').trim()}</h2>
                        <span className="text-[10px] font-semibold text-zinc-200">{currentDateString}</span>
                      </div>
                      <div className="w-12 h-12 rounded-full border border-white/25 flex items-center justify-center relative">
                        <span className="text-[10px] font-bold">UTC-7</span>
                        {/* subtle second ring animation */}
                        <div className="absolute inset-0 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin duration-3000" />
                      </div>
                    </div>

                    {/* INTERACTIVE AGENDA WIDGET */}
                    <div 
                      onClick={() => handleLaunchApp('scheduler')}
                      className="bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md rounded-[24px] p-4 text-zinc-800 dark:text-zinc-200 border border-[#CAC4D0]/30 shadow-md cursor-pointer hover:scale-[1.02] transition-transform"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className={`text-xs font-black ${theme.primaryText} uppercase tracking-widest flex items-center gap-1.5`}>
                          <CalendarDays className="w-4 h-4" /> 오늘의 아젠다
                        </h3>
                        <span className={`text-[10px] font-bold ${theme.accent} px-2 py-0.5 rounded-full`}>
                          {todayEvents.length}개
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {todayEvents.length === 0 ? (
                          <div className="py-2 text-center">
                            <p className="text-zinc-400 dark:text-zinc-500 text-[11px] font-medium">오늘 예정된 남은 일정이 없습니다.</p>
                            <span className="text-[9px] text-indigo-500 dark:text-indigo-400 hover:underline mt-0.5 inline-block">첫 일정 만들기</span>
                          </div>
                        ) : (
                          todayEvents.slice(0, 3).map(e => (
                            <div key={e.id} className="flex items-center gap-2 justify-between py-1 border-b border-zinc-100 dark:border-zinc-800/40 last:border-none">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                                <span className="text-xs font-bold truncate text-zinc-900 dark:text-zinc-100 max-w-[150px]">{e.title}</span>
                              </div>
                              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 shrink-0">{e.startTime}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM ROW: APP SHORTCUT ICONS */}
                  <div className="space-y-5">
                    {/* App Grid */}
                    <div className="grid grid-cols-4 gap-4 text-center">
                      
                      {/* Scheduler App */}
                      <button 
                        onClick={() => handleLaunchApp('scheduler')}
                        className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                      >
                        <div className={`w-13 h-13 rounded-2xl ${theme.primary} shadow-lg flex items-center justify-center transition-colors`}>
                          <CalendarDays className="w-6.5 h-6.5 stroke-[2]" />
                        </div>
                        <span className="text-[10px] font-extrabold text-white drop-shadow">일정 관리</span>
                      </button>

                      {/* Mock Camera App */}
                      <button 
                        onClick={() => handleLaunchApp('camera')}
                        className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                      >
                        <div className="w-13 h-13 rounded-2xl bg-zinc-800 text-white shadow-lg flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                          <Camera className="w-6.5 h-6.5" />
                        </div>
                        <span className="text-[10px] font-extrabold text-white drop-shadow">카메라</span>
                      </button>

                      {/* System Settings Shortcut */}
                      <button 
                        onClick={() => handleLaunchApp('settings')}
                        className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                      >
                        <div className="w-13 h-13 rounded-2xl bg-teal-700 text-white shadow-lg flex items-center justify-center group-hover:bg-teal-600 transition-colors">
                          <Settings className="w-6.5 h-6.5" />
                        </div>
                        <span className="text-[10px] font-extrabold text-white drop-shadow">설정</span>
                      </button>

                      {/* Wallpaper Switcher Widget inside system */}
                      <button 
                        onClick={nextWallpaper}
                        className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                      >
                        <div className="w-13 h-13 rounded-2xl bg-rose-500 text-white shadow-lg flex items-center justify-center group-hover:bg-rose-400 transition-colors">
                          <Sun className="w-6.5 h-6.5" />
                        </div>
                        <span className="text-[10px] font-extrabold text-white drop-shadow">벽지 변경</span>
                      </button>
                    </div>

                    {/* Google Pill Search Bar */}
                    <div className="bg-white/85 backdrop-blur-md rounded-full px-4 py-2 flex items-center justify-between border border-white/20 shadow-md">
                      <div className="flex items-center gap-2 text-zinc-500 text-xs font-semibold">
                        <Search className="w-4 h-4 text-zinc-400" />
                        <input 
                          type="text" 
                          placeholder="Google 검색..." 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="bg-transparent border-none focus:outline-none text-zinc-800 placeholder-zinc-400 font-medium text-xs w-[180px]"
                        />
                      </div>
                      <div className={`w-5 h-5 rounded-full ${theme.primary} flex items-center justify-center text-[10px] font-bold`}>G</div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ACTIVE RUNNING APPLICATION VIEW (Scheduler or Camera) */}
              {currentScreen === 'app' && activeApp && (
                <motion.div
                  key="app-screen"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 240 }}
                  className="absolute inset-0 z-10 flex flex-col"
                >
                  {/* SCHEDULER APPLICATION INSTANCE */}
                  {activeApp === 'scheduler' && (
                    <SchedulerApp 
                      events={events}
                      setEvents={setEvents}
                      activeTab={activeTab}
                      setActiveTab={setActiveTab}
                      onAddNotification={addNotification}
                      themeSeed={settings.themeSeed}
                      setThemeSeed={(seed) => setSettings(p => ({ ...p, themeSeed: seed }))}
                      isDarkMode={settings.isDarkMode}
                      setIsDarkMode={(val) => setSettings(p => ({ ...p, isDarkMode: val }))}
                      onCloseApp={handleGoHome}
                    />
                  )}

                  {/* SIMULATED CAMERA APPLICATION */}
                  {activeApp === 'camera' && (
                    <div className="absolute inset-0 bg-black flex flex-col justify-between text-white p-5">
                      {/* Camera Header */}
                      <div className="flex justify-between items-center pt-6">
                        <span className="text-xs font-bold text-zinc-300">Front Shutter Viewfinder</span>
                        <button 
                          onClick={handleGoHome}
                          className="p-1.5 rounded-full bg-zinc-800 text-zinc-200"
                        >
                          나가기
                        </button>
                      </div>

                      {/* Viewport Box */}
                      <div className="aspect-square w-full rounded-[24px] bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden relative shadow-inner">
                        {isCameraActive && cameraStream ? (
                          <video 
                            ref={videoRef} 
                            autoPlay 
                            playsInline 
                            muted
                            className="w-full h-full object-cover scale-x-[-1]"
                          />
                        ) : (
                          <div className="text-center p-6 space-y-3">
                            <Camera className="w-12 h-12 mx-auto text-zinc-600 animate-pulse" />
                            <p className="text-xs text-zinc-400">카메라 웹캠 시뮬레이터</p>
                            <button
                              onClick={startCamera}
                              className="px-4 py-2 rounded-full bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-500 transition-colors"
                            >
                              카메라 켜기 (권한 허용 필요)
                            </button>
                          </div>
                        )}
                        <span className="absolute bottom-3 left-4 bg-black/60 px-3 py-1 rounded-full text-[9px] font-bold text-zinc-300">
                          ● LIVE SIMULATOR
                        </span>
                      </div>

                      {/* Camera Actions Footer */}
                      <div className="flex justify-center items-center gap-6 pb-4">
                        <div className="w-10 h-10 rounded-full border border-zinc-700 flex items-center justify-center text-xs">
                          1x
                        </div>
                        <button 
                          onClick={() => {
                            addNotification('📸 찰칵!', '카메라 셔터가 작동하여 모의 갤러리에 저장되었습니다.', 'Camera');
                            alert('사진 촬영이 완료되었습니다! (시뮬레이터)');
                          }}
                          className="w-18 h-18 rounded-full border-4 border-white bg-zinc-100 text-zinc-900 font-extrabold flex items-center justify-center text-xs transition-transform active:scale-90"
                        >
                          SHUTTER
                        </button>
                        <button 
                          onClick={() => {
                            if (cameraStream) stopCamera();
                            else startCamera();
                          }}
                          className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-[10px]"
                        >
                          {cameraStream ? 'OFF' : 'ON'}
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

            </AnimatePresence>
          </div>

          {/* SYSTEM NAVIGATION BAR (BOTTOM PILL BUTTONS ACCENT) */}
          <div className="h-11 bg-transparent flex justify-center items-center shrink-0 z-30 pointer-events-none">
            <div className="pointer-events-auto flex justify-around items-center w-4/5">
              {/* Native android gestural pill line */}
              <button 
                onClick={handleGoHome}
                className="w-24 h-1.5 bg-white/70 hover:bg-white dark:bg-zinc-700/70 dark:hover:bg-zinc-500 rounded-full cursor-pointer transition-colors"
                title="위로 쓸어올리거나 탭하여 홈화면으로 나가기"
              />
            </div>
          </div>

          {/* 3. ANDROID SYSTEM NOTIFICATION SHADE (PULL-DOWN DRAWER) */}
          <AnimatePresence>
            {isNotificationShadeOpen && (
              <motion.div
                initial={{ y: '-100%' }}
                animate={{ y: 0 }}
                exit={{ y: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="absolute inset-0 bg-zinc-950/95 text-white z-40 p-6 flex flex-col justify-between overflow-y-auto"
              >
                {/* Header of Drawer */}
                <div className="space-y-4 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-indigo-400">퀵 세팅 및 알림 센터</span>
                    <button 
                      onClick={() => setIsNotificationShadeOpen(false)}
                      className="p-1 rounded-full bg-zinc-800 text-zinc-400 hover:text-white"
                    >
                      <ChevronDown className="w-5 h-5 rotate-180" />
                    </button>
                  </div>

                  {/* QUICK SETTINGS TOGGLES (GRID) */}
                  <div className="grid grid-cols-3 gap-2.5">
                    
                    {/* Wi-Fi Toggle */}
                    <div className="bg-zinc-900 rounded-2xl p-3 flex flex-col justify-between h-20 border border-zinc-800">
                      <Wifi className="w-4 h-4 text-emerald-400" />
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 block">Wi-Fi</span>
                        <span className="text-xs font-bold text-emerald-400">연결됨</span>
                      </div>
                    </div>

                    {/* Dark mode Sync Toggle */}
                    <button 
                      onClick={() => setSettings(p => ({ ...p, isDarkMode: !p.isDarkMode }))}
                      className="bg-zinc-900 rounded-2xl p-3 flex flex-col justify-between h-20 border border-zinc-800 text-left cursor-pointer hover:bg-zinc-850"
                    >
                      {settings.isDarkMode ? (
                        <Moon className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <Sun className="w-4 h-4 text-amber-400" />
                      )}
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 block">다크 모드</span>
                        <span className="text-xs font-bold text-zinc-100">{settings.isDarkMode ? '켜짐' : '꺼짐'}</span>
                      </div>
                    </button>

                    {/* Do Not Disturb */}
                    <button 
                      onClick={() => setSettings(p => ({ ...p, doNotDisturb: !p.doNotDisturb }))}
                      className="bg-zinc-900 rounded-2xl p-3 flex flex-col justify-between h-20 border border-zinc-800 text-left cursor-pointer hover:bg-zinc-850"
                    >
                      <Moon className={`w-4 h-4 ${settings.doNotDisturb ? 'text-red-400' : 'text-zinc-500'}`} />
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 block">방해 금지</span>
                        <span className="text-xs font-bold text-zinc-100">{settings.doNotDisturb ? '켜짐' : '꺼짐'}</span>
                      </div>
                    </button>

                    {/* Change dynamic seed palette */}
                    <button 
                      onClick={() => {
                        const seeds: AndroidThemeSeed[] = ['indigo', 'emerald', 'amber', 'rose', 'violet', 'slate'];
                        const curIdx = seeds.indexOf(settings.themeSeed);
                        const nextSeed = seeds[(curIdx + 1) % seeds.length];
                        setSettings(p => ({ ...p, themeSeed: nextSeed }));
                      }}
                      className="bg-zinc-900 rounded-2xl p-3 flex flex-col justify-between h-20 border border-zinc-800 text-left cursor-pointer hover:bg-zinc-850"
                    >
                      <div className="w-4.5 h-4.5 rounded-full" style={{ backgroundColor: theme.raw }} />
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 block">테마 색상</span>
                        <span className="text-xs font-bold text-zinc-100 uppercase">{settings.themeSeed}</span>
                      </div>
                    </button>

                    {/* Wallpaper shortcut */}
                    <button 
                      onClick={nextWallpaper}
                      className="bg-zinc-900 rounded-2xl p-3 flex flex-col justify-between h-20 border border-zinc-800 text-left cursor-pointer hover:bg-zinc-850"
                    >
                      <Sun className="w-4 h-4 text-rose-400" />
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 block">배경화면</span>
                        <span className="text-xs font-bold text-zinc-100">벽지 {settings.wallpaperIndex + 1}</span>
                      </div>
                    </button>

                    {/* Mock Notification simulation tester button */}
                    <button 
                      onClick={triggerTestNotification}
                      className="bg-indigo-600/20 hover:bg-indigo-600/30 rounded-2xl p-3 flex flex-col justify-between h-20 border border-indigo-500/20 text-left cursor-pointer"
                    >
                      <Play className="w-4 h-4 text-indigo-400 animate-pulse" />
                      <div>
                        <span className="text-[10px] font-extrabold text-indigo-300 block uppercase tracking-wider">알림 테스트</span>
                        <span className="text-xs font-bold text-white">모의 알림 발송</span>
                      </div>
                    </button>

                  </div>

                  {/* Brightness / Volume Sliders Simulation */}
                  <div className="space-y-2 bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
                    <div className="flex items-center gap-3">
                      <Sun className="w-4 h-4 text-zinc-400" />
                      <input 
                        type="range"
                        min="10"
                        max="100"
                        value={settings.systemVolume}
                        onChange={(e) => setSettings(p => ({ ...p, systemVolume: parseInt(e.target.value, 10) }))}
                        className="flex-1 accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg cursor-pointer"
                      />
                      <span className="text-[10px] text-zinc-400 font-bold w-6 text-right">{settings.systemVolume}%</span>
                    </div>
                  </div>

                  {/* ACTIVE ALERTS LIST */}
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-zinc-400">수신된 알림 ({notifications.length}개)</span>
                      {notifications.length > 0 && (
                        <button 
                          onClick={clearNotifications}
                          className="text-[10px] font-extrabold text-indigo-400 hover:underline"
                        >
                          전체 삭제
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
                      {notifications.length === 0 ? (
                        <div className="bg-zinc-900/60 rounded-2xl p-6 text-center border border-zinc-800">
                          <p className="text-zinc-500 text-xs">새로 수신된 알림이 없습니다.</p>
                        </div>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id}
                            className="bg-zinc-900/80 rounded-2xl p-3.5 border border-zinc-800 flex gap-3 relative group"
                          >
                            <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0">
                              <Bell className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-center">
                                <span className="text-[9px] font-extrabold text-zinc-500 tracking-wider uppercase">{notif.appName}</span>
                                <span className="text-[9px] text-zinc-500">{notif.time}</span>
                              </div>
                              <h4 className="text-xs font-bold text-zinc-200 mt-0.5 truncate">{notif.title}</h4>
                              <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">{notif.message}</p>
                              {notif.eventId && (
                                <button
                                  onClick={() => {
                                    setIsNotificationShadeOpen(false);
                                    handleLaunchApp('scheduler');
                                    setActiveTab('calendar');
                                  }}
                                  className="mt-2 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 py-1 px-3 rounded-full hover:bg-indigo-500/30 transition-colors"
                                >
                                  일정 자세히 보기
                                </button>
                              )}
                            </div>
                            <button
                              onClick={() => setNotifications(prev => prev.filter(n => n.id !== notif.id))}
                              className="absolute top-3.5 right-3.5 p-1 rounded-full text-zinc-500 hover:text-red-400 bg-zinc-800/20 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>

                {/* Footer of Drawer */}
                <div className="flex justify-between items-center py-3 border-t border-zinc-800 mt-4 text-[10px] text-zinc-500">
                  <span>안드로이드 에뮬레이터 UI v14.0</span>
                  <button 
                    onClick={() => {
                      setIsNotificationShadeOpen(false);
                      handleLaunchApp('settings');
                    }}
                    className="text-indigo-400 font-extrabold flex items-center gap-1"
                  >
                    <Settings className="w-3 h-3" /> 시스템 설정 바로가기
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* PHYSICAL HARDWARE SIDE BUTTONS (POWER & VOLUME HUD) */}
        {/* Power button right side */}
        <div 
          onClick={togglePower}
          className="absolute right-[-4px] top-[140px] w-[5px] h-12 bg-zinc-800 rounded-l-md hover:bg-zinc-700 cursor-pointer active:translate-x-[-1px] transition-all z-50"
          title="물리 전원 버튼"
        />
        {/* Volume Up */}
        <div 
          onClick={() => handleVolumeChange(true)}
          className="absolute right-[-4px] top-[210px] w-[5px] h-10 bg-zinc-800 rounded-l-md hover:bg-zinc-700 cursor-pointer active:translate-x-[-1px] transition-all z-50"
          title="음량 올리기"
        />
        {/* Volume Down */}
        <div 
          onClick={() => handleVolumeChange(false)}
          className="absolute right-[-4px] top-[260px] w-[5px] h-10 bg-zinc-800 rounded-l-md hover:bg-zinc-700 cursor-pointer active:translate-x-[-1px] transition-all z-50"
          title="음량 내리기"
        />

        {/* SIMULATED ANDROID VOLUME POP-UP HUD OVERLAY */}
        <AnimatePresence>
          {showVolumeHUD && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="absolute right-3 top-[190px] bg-zinc-950/90 text-white rounded-2xl py-3.5 px-2 flex flex-col items-center gap-3.5 border border-zinc-800/80 z-50 shadow-xl w-10"
            >
              <span className="text-[8px] font-extrabold text-zinc-400">{settings.systemVolume}%</span>
              <div className="w-1.5 h-20 bg-zinc-800 rounded-full overflow-hidden relative flex flex-col justify-end">
                <div 
                  className="bg-indigo-500 w-full rounded-full transition-all"
                  style={{ height: `${settings.systemVolume}%` }}
                />
              </div>
              {settings.systemVolume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-zinc-200" />
              )}
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* DETAILED HELPER USER GUIDE PANEL ON THE RIGHT DESKTOP VIEW */}
      <div className="hidden xl:flex flex-col gap-5 w-[340px] ml-8 bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-lg border border-zinc-200/50 dark:border-zinc-800">
        <div>
          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block">EMULATOR GUIDE</span>
          <h2 className="text-lg font-black text-zinc-900 dark:text-white mt-1">📱 모바일 인터랙션 가이드</h2>
        </div>

        <div className="space-y-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          <div className="flex gap-2">
            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold">1</div>
            <p>
              <strong>알림 센터 풀다운 제스처:</strong> 상단 시간 영역(Status bar)을 클릭하면 와이파이, 테마 동기화, 볼륨 및 <strong>모의 알림 발생기</strong> 퀵메뉴가 열립니다.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold">2</div>
            <p>
              <strong>물리 볼륨 & 전원 버튼:</strong> 폰 프레임 우측에 튀어나온 3개의 버튼을 클릭하여 화면 잠금, 음량 조절 HUD를 제어할 수 있습니다.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold">3</div>
            <p>
              <strong>하단 제스처 바:</strong> 화면 하단의 흰색 가로 막대 영역을 탭하면 앱을 종료하고 홈 화면으로 즉시 돌아갑니다.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold">4</div>
            <p>
              <strong>홈 위젯 연동:</strong> 홈 화면의 캘린더 아젠다 위젯은 앱에 연동되어 오늘 일정을 실시간으로 렌더링하며 클릭 시 상세 탭으로 진입합니다.
            </p>
          </div>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
          <span className="text-[9px] font-extrabold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">REALTIME WATCHDOG</span>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
            시뮬레이터가 백그라운드에서 실행되며 일정이 도래하면 안드로이드 상단 팝업 알림을 띄웁니다!
          </p>
        </div>
      </div>

    </div>
  );
}
