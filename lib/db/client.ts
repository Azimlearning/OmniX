import { Database } from 'bun:sqlite';
import { readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';

const DB_PATH = process.env.OMNIX_DB_PATH ?? join(homedir(), 'OmniX', 'omnix.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(readFileSync(join(import.meta.dir, 'schema.sql'), 'utf-8'));
