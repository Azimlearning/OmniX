import Database from 'better-sqlite3';
import { readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const moduleDir = dirname(fileURLToPath(import.meta.url));

const DB_PATH = process.env.OMNIX_DB_PATH ?? join(homedir(), 'OmniX', 'omnix.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(readFileSync(join(moduleDir, 'schema.sql'), 'utf-8'));
