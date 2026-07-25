import { db } from '@/lib/db/client';
import { createLocalJobRepository } from './local';
import { createNeonJobRepository } from './neon';
export { createNeonJobRepository } from './neon';
import type { JobRepository } from './types';

export * from './types';
export { createLocalJobRepository } from './local';

export function jobRepository(): JobRepository {
  if (process.env.OMNIX_DB_MODE === 'neon') {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is required when OMNIX_DB_MODE=neon');
    return createNeonJobRepository(connectionString);
  }
  return createLocalJobRepository(db);
}
