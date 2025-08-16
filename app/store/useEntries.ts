import { create } from 'zustand';
import { MoodEntry } from '@db/entries.repo';
import { EntriesRepository } from '@db/entries.repo';
import { format } from 'date-fns';

interface EntriesState {
  entriesRepo: EntriesRepository;
  entries: Map<string, MoodEntry>;
  currentEntry: MoodEntry | null;
  isLoading: boolean;
  error: Error | null;
  
  // Actions
  setEntriesRepo: (repo: EntriesRepository) => void;
  fetchEntry: (date: string) => Promise<void>;
  fetchEntries: (startDate: string, endDate: string) => Promise<void>;
  createEntry: (entry: Omit<MoodEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateEntry: (date: string, updates: Partial<Pick<MoodEntry, 'mood' | 'moodEmoji' | 'note'>>) => Promise<void>;
  deleteEntry: (date: string) => Promise<void>;
  
  // Stats
  getStats: (startDate: string, endDate: string) => Promise<{
    total: number;
    avgMood: number;
    goodDays: number;
    badDays: number;
  }>;
  getLongestStreak: (minMood?: number) => Promise<number>;
}

export const useEntriesStore = create<EntriesState>((set, get) => ({
  entriesRepo: null as unknown as EntriesRepository,
  entries: new Map<string, MoodEntry>(),
  currentEntry: null,
  isLoading: false,
  error: null,
  
  setEntriesRepo: (repo: EntriesRepository) => set({ entriesRepo: repo }),

  fetchEntry: async (date) => {
    set({ isLoading: true, error: null });
    try {
      const entry = await get().entriesRepo.getEntry(date);
      if (entry) {
        set((state) => ({
          entries: new Map(state.entries).set(date, entry),
          currentEntry: format(new Date(), 'yyyy-MM-dd') === date ? entry : state.currentEntry,
        }));
      }
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchEntries: async (startDate, endDate) => {
    set({ isLoading: true, error: null });
    try {
      const entries = await get().entriesRepo.getEntries(startDate, endDate);
      set((state) => ({
        entries: entries.reduce((map, entry) => {
          map.set(entry.date, entry);
          return map;
        }, new Map(state.entries)),
      }));
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  createEntry: async (entry) => {
    set({ isLoading: true, error: null });
    try {
      const newEntry = await get().entriesRepo.createEntry(entry);
      set((state) => ({
        entries: new Map(state.entries).set(newEntry.date, newEntry),
        currentEntry: format(new Date(), 'yyyy-MM-dd') === newEntry.date ? newEntry : state.currentEntry,
      }));
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  updateEntry: async (date, updates) => {
    set({ isLoading: true, error: null });
    try {
      const updatedEntry = await get().entriesRepo.updateEntry(date, updates);
      set((state) => ({
        entries: new Map(state.entries).set(date, updatedEntry),
        currentEntry: state.currentEntry?.date === date ? updatedEntry : state.currentEntry,
      }));
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  deleteEntry: async (date) => {
    set({ isLoading: true, error: null });
    try {
      await get().entriesRepo.deleteEntry(date);
      set((state) => {
        const newEntries = new Map(state.entries);
        newEntries.delete(date);
        return {
          entries: newEntries,
          currentEntry: state.currentEntry?.date === date ? null : state.currentEntry,
        };
      });
    } catch (error) {
      set({ error: error as Error });
    } finally {
      set({ isLoading: false });
    }
  },

  getStats: async (startDate, endDate) => {
    set({ isLoading: true, error: null });
    try {
      return await get().entriesRepo.getStats(startDate, endDate);
    } catch (error) {
      set({ error: error as Error });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  getLongestStreak: async (minMood = 4) => {
    set({ isLoading: true, error: null });
    try {
      return await get().entriesRepo.getLongestStreak(minMood);
    } catch (error) {
      set({ error: error as Error });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },
}));
