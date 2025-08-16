import { v4 as uuidv4 } from 'uuid';
import { Database } from './database';

export interface MoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood?: number; // 1-5
  moodEmoji?: string;
  note?: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export class EntriesRepository {
  constructor(private db: Database) {}

  async getEntry(date: string): Promise<MoodEntry | null> {
    const results = await this.db.exec(
      ['SELECT * FROM entries WHERE date = ?'],
      [date],
      true
    );

    return results[0].rows.length > 0
      ? (results[0].rows._array[0] as MoodEntry)
      : null;
  }

  async getEntries(startDate: string, endDate: string): Promise<MoodEntry[]> {
    const results = await this.db.exec(
      ['SELECT * FROM entries WHERE date BETWEEN ? AND ? ORDER BY date'],
      [[startDate, endDate]],
      true
    );

    return results[0].rows._array as MoodEntry[];
  }

  async createEntry(entry: Omit<MoodEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<MoodEntry> {
    const now = new Date().toISOString();
    const id = uuidv4();
    
    const newEntry: MoodEntry = {
      ...entry,
      id,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.exec(
      [
        'INSERT INTO entries (id, date, mood, moodEmoji, note, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ],
      [[newEntry.id, newEntry.date, newEntry.mood, newEntry.moodEmoji, newEntry.note, newEntry.createdAt, newEntry.updatedAt]]
    );

    return newEntry;
  }

  async updateEntry(
    date: string,
    updates: Pick<MoodEntry, 'mood' | 'moodEmoji' | 'note'>
  ): Promise<MoodEntry> {
    const now = new Date().toISOString();
    const entry = await this.getEntry(date);

    if (!entry) {
      throw new Error(`No entry found for date: ${date}`);
    }

    const updatedEntry: MoodEntry = {
      ...entry,
      ...updates,
      updatedAt: now,
    };

    await this.db.exec(
      [
        'UPDATE entries SET mood = ?, moodEmoji = ?, note = ?, updatedAt = ? WHERE date = ?',
      ],
      [[updatedEntry.mood, updatedEntry.moodEmoji, updatedEntry.note, updatedEntry.updatedAt, date]]
    );

    return updatedEntry;
  }

  async deleteEntry(date: string): Promise<void> {
    await this.db.exec(
      ['DELETE FROM entries WHERE date = ?'],
      [date]
    );
  }

  async getStats(startDate: string, endDate: string) {
    const results = await this.db.exec([`
      SELECT 
        COUNT(*) as total,
        AVG(CASE WHEN mood IS NOT NULL THEN mood END) as avgMood,
        COUNT(CASE WHEN mood >= 4 OR moodEmoji IN ('😊', '😄') THEN 1 END) as goodDays,
        COUNT(CASE WHEN mood <= 2 OR moodEmoji IN ('😞', '😢') THEN 1 END) as badDays
      FROM entries 
      WHERE date BETWEEN ? AND ?
    `], [[startDate, endDate]], true);

    return results[0].rows._array[0] as {
      total: number;
      avgMood: number;
      goodDays: number;
      badDays: number;
    };
  }

  async getLongestStreak(minMood = 4): Promise<number> {
    const results = await this.db.exec([`
      WITH RECURSIVE
      dates(date, streak, mood) AS (
        SELECT 
          date,
          1,
          mood
        FROM entries
        WHERE mood >= ? OR moodEmoji IN ('😊', '😄')
        UNION ALL
        SELECT
          entries.date,
          dates.streak + 1,
          entries.mood
        FROM entries
        JOIN dates ON date(entries.date) = date(dates.date, '+1 day')
        WHERE entries.mood >= ? OR entries.moodEmoji IN ('😊', '😄')
      )
      SELECT MAX(streak) as maxStreak FROM dates
    `], [[minMood, minMood]], true);

    return (results[0].rows._array[0] as { maxStreak: number }).maxStreak || 0;
  }
}
