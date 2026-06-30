export type EventCategory = 'personal' | 'work' | 'study' | 'health' | 'family';
export type EventPriority = 'low' | 'medium' | 'high';

export interface ScheduleEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  category: EventCategory;
  priority: EventPriority;
  color: string; // hex or tailwind class name
  completed: boolean;
  notificationEnabled: boolean;
  notificationFired?: boolean;
}

export interface AndroidNotification {
  id: string;
  title: string;
  message: string;
  time: string; // HH:MM or relative
  appName: string;
  icon: string; // Lucide icon name
  eventId?: string;
}

export type AndroidThemeSeed = 'm3' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export interface AndroidSettings {
  themeSeed: AndroidThemeSeed;
  isDarkMode: boolean;
  wallpaperIndex: number;
  use24Hour: boolean;
  systemVolume: number; // 0-100
  doNotDisturb: boolean;
}

export type AndroidActiveTab = 'calendar' | 'agenda' | 'insights' | 'settings';
export type AndroidScreen = 'home' | 'app' | 'lock';
