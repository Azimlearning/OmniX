import { db } from '@/lib/db/client';
import { demoMode } from '@/lib/demo';
import { createLocalJobRepository } from './local';
import { createNeonJobRepository } from './neon';
export { createNeonJobRepository } from './neon';
import type { JobRepository } from './types';

export * from './types';
export { createLocalJobRepository } from './local';

export function jobRepository(): JobRepository {
  const repository = chosenRepository();
  if (!demoMode()) return repository;
  // Visitors to a public demo must never see each other's file names.
  return { ...repository, list: async () => [], summary: async () => ({ totalJobs: 0, totalCost: 0, savedOutputs: 0, byModule: [], byProvider: [] }) };
}

function chosenRepository(): JobRepository {
  if (process.env.OMNIX_DB_MODE === 'neon') {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is required when OMNIX_DB_MODE=neon');
    return createNeonJobRepository(connectionString);
  }
  return createLocalJobRepository(db);
}
