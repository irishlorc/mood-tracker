import { create } from 'zustand';
import * as Notifications from 'expo-notifications';
import { format } from 'date-fns';
import { useSettingsStore } from './useSettings';
import { useEntriesStore } from './useEntries';

interface RemindersState {
  hasPermission: boolean | null;
  isLoading: boolean;
  error: Error | null;

  // Actions
  checkPermission: () => Promise<void>;
  requestPermission: () => Promise<void>;
  scheduleReminder: () => Promise<void>;
  cancelReminder: () => Promise<void>;
  getNextReminder: () => Promise<Notifications.NotificationRequest | null>;
}

export const useRemindersStore = create<RemindersState>((set, get) => ({
  hasPermission: null,
  isLoading: false,
  error: null,

  checkPermission: async () => {
    set({ isLoading: true, error: null });
    try {
      const { status } = await Notifications.getPermissionsAsync();
      set({ hasPermission: status === 'granted' });
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  requestPermission: async () => {
    set({ isLoading: true, error: null });
    try {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowDisplayInCarPlay: true,
          allowCriticalAlerts: true,
          provideAppNotificationSettings: true,
          allowProvisional: true,
        },
      });
      set({ hasPermission: status === 'granted' });
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  scheduleReminder: async () => {
    set({ isLoading: true, error: null });
    try {
      const settings = useSettingsStore.getState();
      if (!settings.reminderEnabled) return;

      // Cancel existing reminder
      await get().cancelReminder();

      // Parse reminder time
      const [hours, minutes] = settings.reminderTime.split(':').map(Number);

      // Schedule a daily notification
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "How was your day?",
          body: "Take a moment to reflect and log your mood.",
          data: { type: 'daily-reminder' },
        },
        trigger: {
          type: 'daily',
          hour: hours,
          minute: minutes
        } as Notifications.NotificationTriggerInput,
      });
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  cancelReminder: async () => {
    set({ isLoading: true, error: null });
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  getNextReminder: async () => {
    set({ isLoading: true, error: null });
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      const dailyReminders = scheduledNotifications.filter(
        n => n.content.data?.type === 'daily-reminder'
      );

      return dailyReminders[0] || null;
    } catch (error) {
      set({ error: error as Error });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },
}));
