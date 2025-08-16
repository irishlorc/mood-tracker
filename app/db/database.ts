import * as SQLite from 'expo-sqlite';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';

const DATABASE_NAME = 'mood-tracker.db';
const SCHEMA_SQL = `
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
`;

export interface SQLResultSet {
  insertId?: number;
  rowsAffected: number;
  rows: {
    length: number;
    item: (index: number) => any;
    _array: any[];
  };
}

export interface SQLTransaction {
  executeSql: (
    sqlStatement: string,
    args?: (string | number | null)[],
    callback?: (transaction: SQLTransaction, resultSet: SQLResultSet) => void,
    errorCallback?: (transaction: SQLTransaction, error: Error) => boolean,
  ) => void;
}

export interface Database {
  transaction: (
    callback: (transaction: SQLTransaction) => void,
    errorCallback?: (error: Error) => void,
    successCallback?: () => void,
    readOnly?: boolean,
  ) => void;
  exec: (
    queries: string[],
    params?: (string | number | null | (string | number | null)[])[],
    readOnly?: boolean,
  ) => Promise<SQLResultSet[]>;
}

let db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase(): Promise<Database> {
  if (db) {
    return wrapDatabase(db);
  }

  db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  
  try {
    // Split schema into individual statements
    const statements = SCHEMA_SQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    // Check if schema is already initialized
    const result = await db.getFirstAsync<{ name: string }>(
      'SELECT name FROM sqlite_master WHERE type="table" AND name="meta"'
    );

    if (!result) {
      // Execute all schema statements
      for (const statement of statements) {
        await db.execAsync(statement);
      }
      
      // Set schema version
      await db.runAsync(
        'INSERT INTO meta (key, value) VALUES (?, ?)',
        ['schema_version', '1']
      );
    }

    return wrapDatabase(db);
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

function wrapDatabase(sqliteDb: SQLite.SQLiteDatabase): Database {
  return {
    transaction: (callback, errorCallback, successCallback, readOnly = false) => {
      const runInTx = async () => {
        try {
          const tx: SQLTransaction = {
            executeSql: async (sqlStatement, args = [], callback, errorCallback) => {
              try {
                let result;
                if (args.length > 0) {
                  result = await sqliteDb.runAsync(sqlStatement, args);
                  if (callback) {
                    callback(tx, {
                      insertId: result.lastInsertRowId,
                      rowsAffected: result.changes,
                      rows: {
                        length: 0,
                        item: () => null,
                        _array: [],
                      },
                    });
                  }
                } else {
                  result = await sqliteDb.getAllAsync(sqlStatement);
                  if (callback) {
                    callback(tx, {
                      insertId: undefined,
                      rowsAffected: 0,
                      rows: {
                        length: result.length,
                        item: (idx: number) => result[idx],
                        _array: result,
                      },
                    });
                  }
                }
              } catch (error) {
                if (errorCallback) {
                  errorCallback(tx, error as Error);
                }
              }
            },
          };

          await callback(tx);
          
          if (successCallback) {
            successCallback();
          }
        } catch (error) {
          if (errorCallback) {
            errorCallback(error as Error);
          }
        }
      };

      runInTx();
    },
    exec: async (queries, params = [], readOnly = false) => {
      const results = await Promise.all(
        queries.map(async (query, i) => {
          const param = params[i];
          
          if (param) {
            const result = await sqliteDb.runAsync(
              query, 
              Array.isArray(param) ? param : [param]
            );
            return {
              insertId: result.lastInsertRowId,
              rowsAffected: result.changes,
              rows: {
                length: 0,
                item: () => null,
                _array: [],
              },
            };
          } else {
            const rows = await sqliteDb.getAllAsync(query);
            return {
              insertId: undefined,
              rowsAffected: 0,
              rows: {
                length: rows.length,
                item: (idx: number) => rows[idx],
                _array: rows,
              },
            };
          }
        })
      );

      return results;
    },
  };
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
