import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const defaultDatabasePath = join(moduleDir, 'data', 'storm.sqlite');

export const LOCAL_DATABASE_PATH = resolve(
  process.env.STORM_LOCAL_DB_PATH || defaultDatabasePath
);

let database;

export function initializeLocalDatabase() {
  if (database) return database;

  mkdirSync(dirname(LOCAL_DATABASE_PATH), { recursive: true });
  database = new DatabaseSync(LOCAL_DATABASE_PATH);

  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS phone_leases (
      phone TEXT PRIMARY KEY,
      server_id TEXT NOT NULL DEFAULT 'local',
      lease_token TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS phone_owners (
      phone TEXT PRIMARY KEY,
      owner_type TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      server_id TEXT NOT NULL DEFAULT 'local',
      lease_token TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'offline',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_phone_owners_owner
      ON phone_owners(owner_type, owner_id);

    CREATE INDEX IF NOT EXISTS idx_phone_owners_state
      ON phone_owners(state);
  `);

  return database;
}

export function getLocalDatabase() {
  if (!database) {
    throw new Error('Local database has not been initialized');
  }
  return database;
}
