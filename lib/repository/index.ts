import { db } from '@/lib/db/client';
import { isVisitor } from '@/lib/visitor';
import { createLocalJobRepository } from './local';
import { createNeonJobRepository } from './neon';
export { createNeonJobRepository } from './neon';
import type { JobRepository } from './types';

export * from './types';
export { createLocalJobRepository } from './local';

export function jobRepository(): JobRepository {
  const repository = chosenRepository();
  return {
    ...repository,
    // Visitors to a public site must never see the owner's or each other's file names.
    list: async (limit) => ((await isVisitor()) ? [] : repository.list(limit)),
    summary: async () => ((await isVisitor()) ? { totalJobs: 0, totalCost: 0, savedOutputs: 0, byModule: [], byProvider: [] } : repository.summary()),
  };
}

function chosenRepository(): JobRepository {
  // On Vercel a connected database is there to be used: the only other choice is a throwaway file.
  if (process.env.OMNIX_DB_MODE === 'neon' || (process.env.VERCEL === '1' && process.env.DATABASE_URL)) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is required when OMNIX_DB_MODE=neon');
    return createNeonJobRepository(connectionString);
  }
  return createLocalJobRepository(db);
}
