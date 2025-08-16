import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type MoodScale = 'numeric' | 'emoji';
export type Theme = 'light' | 'dark' | 'system';
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

interface Settings {
  scaleType: MoodScale;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  reminderDays: WeekDay[];
  theme: Theme;
  lastSyncDate?: string;
}

interface SettingsState extends Settings {
  setScaleType: (type: MoodScale) => void;
  setReminderEnabled: (enabled: boolean) => void;
  setReminderTime: (time: string) => void;
  setReminderDays: (days: WeekDay[]) => void;
  setTheme: (theme: Theme) => void;
  setLastSyncDate: (date: string) => void;
  resetSettings: () => void;
}

const defaultSettings: Settings = {
  scaleType: 'numeric',
  reminderEnabled: false,
  reminderTime: '20:00',
  reminderDays: [1, 2, 3, 4, 5], // Monday to Friday
  theme: 'system',
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      setScaleType: (type) => set({ scaleType: type }),
      
      setReminderEnabled: (enabled) => set({ reminderEnabled: enabled }),
      
      setReminderTime: (time) => set({ reminderTime: time }),
      
      setReminderDays: (days) => set({ reminderDays: days }),
      
      setTheme: (theme) => set({ theme: theme }),
      
      setLastSyncDate: (date) => set({ lastSyncDate: date }),
      
      resetSettings: () => set(defaultSettings),
    }),
    {
      name: 'mood-tracker-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
