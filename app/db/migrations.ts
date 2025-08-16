import { Database } from './database';

export interface Migration {
  version: number;
  up: (db: Database) => Promise<void>;
  down: (db: Database) => Promise<void>;
}

const migrations: Migration[] = [
  {
    version: 1,
    up: async (db) => {
      await db.exec([`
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
      `]);
    },
    down: async (db) => {
      await db.exec([
        'DROP TABLE IF EXISTS entries;',
        'DROP TABLE IF EXISTS meta;',
      ]);
    },
  },
];

export async function getCurrentVersion(db: Database): Promise<number> {
  try {
    const results = await db.exec(
      ['SELECT value FROM meta WHERE key = ?'],
      ['schema_version'],
      true
    );
    return results[0].rows.length > 0
      ? parseInt(results[0].rows._array[0].value, 10)
      : 0;
  } catch {
    return 0;
  }
}

export async function setVersion(db: Database, version: number): Promise<void> {
  await db.exec(
    ['INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)'],
    [['schema_version', version.toString()]]
  );
}

export async function migrate(db: Database, targetVersion?: number): Promise<void> {
  const currentVersion = await getCurrentVersion(db);
  const sortedMigrations = [...migrations].sort((a, b) => a.version - b.version);
  
  if (typeof targetVersion === 'undefined') {
    targetVersion = sortedMigrations[sortedMigrations.length - 1].version;
  }

  if (currentVersion < targetVersion) {
    // Migrate up
    for (const migration of sortedMigrations) {
      if (migration.version > currentVersion && migration.version <= targetVersion) {
        await migration.up(db);
        await setVersion(db, migration.version);
      }
    }
  } else if (currentVersion > targetVersion) {
    // Migrate down
    for (const migration of [...sortedMigrations].reverse()) {
      if (migration.version <= currentVersion && migration.version > targetVersion) {
        await migration.down(db);
        await setVersion(
          db,
          sortedMigrations.find((m) => m.version < migration.version)?.version || 0
        );
      }
    }
  }
}
