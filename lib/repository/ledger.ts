import type { ProviderAttempt } from '@/lib/providers/router';
import { jobRepository } from './index';

/**
 * onAttempt callback for runChain: writes each provider attempt to api_calls (CLAUDE.md rule 7).
 * A ledger failure must never fail work the user has already paid for, so it is logged and dropped.
 */
export function apiCallLedger(jobId: string | null, fn: string) {
  return async (attempt: ProviderAttempt): Promise<void> => {
    try {
      await jobRepository().recordApiCall({ jobId, fn, ...attempt });
    } catch (error) {
      console.error('Could not record provider call in the ledger', error);
    }
  };
}
