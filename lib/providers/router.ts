import type { ProviderChainEntry, ProviderResult } from './types';

// "Use unrestricted" toggle (PRD §4.3 / ADR-017): force a function onto a single lane. This is a
// pure pre-filter applied BEFORE runChain — runChain itself is untouched, so the default path
// (force omitted → managed-first, GPU/local as later fallbacks) is provably unchanged. force:'gpu'
// keeps only the rented-GPU entries (skipping the cheap managed APIs that would refuse the work);
// force:'local' keeps only on-machine entries. If the requested lane has no entry, the result is an
// empty chain → runChain throws AllProvidersFailedError, surfacing a clean "lane not configured"
// failure rather than silently falling back to managed.
export type ForcedLane = 'gpu' | 'local';

export function filterChainByForce<TInput, TOutput>(
  chain: ProviderChainEntry<TInput, TOutput>[],
  force?: ForcedLane
): ProviderChainEntry<TInput, TOutput>[] {
  if (!force) return chain;
  return chain.filter((entry) => entry.kind === force);
}

export class AllProvidersFailedError extends Error {
  attempts: { name: string; error: string }[];
  constructor(attempts: { name: string; error: string }[]) {
    super(`All providers failed: ${attempts.map((a) => `${a.name} (${a.error})`).join(', ')}`);
    this.attempts = attempts;
  }
}

export interface ProviderAttempt {
  provider: string;
  success: boolean;
  costEstimate?: number;
}

export async function runChain<TInput, TOutput>(
  chain: ProviderChainEntry<TInput, TOutput>[],
  input: TInput,
  opts: { onAttempt?: (attempt: ProviderAttempt) => void | Promise<void> } = {}
): Promise<ProviderResult<TOutput>> {
  const attempts: { name: string; error: string }[] = [];
  for (const entry of chain) {
    let result: ProviderResult<TOutput>;
    try {
      result = await entry.run(input);
    } catch (err) {
      await opts.onAttempt?.({ provider: entry.name, success: false });
      attempts.push({ name: entry.name, error: err instanceof Error ? err.message : String(err) });
      continue;
    }
    await opts.onAttempt?.({ provider: result.provider, success: true, costEstimate: result.costEstimate });
    return result;
  }
  throw new AllProvidersFailedError(attempts);
}
