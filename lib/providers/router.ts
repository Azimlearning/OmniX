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

export async function runChain<TInput, TOutput>(
  chain: ProviderChainEntry<TInput, TOutput>[],
  input: TInput
): Promise<ProviderResult<TOutput>> {
  const attempts: { name: string; error: string }[] = [];
  for (const entry of chain) {
    try {
      return await entry.run(input);
    } catch (err) {
      attempts.push({ name: entry.name, error: err instanceof Error ? err.message : String(err) });
    }
  }
  throw new AllProvidersFailedError(attempts);
}
