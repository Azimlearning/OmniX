import Database from 'better-sqlite3';
import { readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const moduleDir = dirname(fileURLToPath(import.meta.url));

// Vercel's deployment filesystem is read-only; /tmp keeps the local-mode fallback runnable.
const defaultDbPath = process.env.VERCEL === '1' ? '/tmp/omnix/omnix.db' : join(homedir(), 'OmniX', 'omnix.db');
const DB_PATH = process.env.OMNIX_DB_PATH ?? defaultDbPath;
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(readFileSync(join(moduleDir, 'schema.sql'), 'utf-8'));
