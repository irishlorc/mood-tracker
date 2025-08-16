-- Initial schema v1
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  date TEXT UNIQUE NOT NULL,
  mood INTEGER CHECK (mood >= 1 AND mood <= 5),
  moodEmoji TEXT,
  note TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  CHECK (mood IS NOT NULL OR moodEmoji IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS entries_date_idx ON entries(date);
