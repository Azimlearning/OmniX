import type { ProviderChainEntry, ProviderResult } from './types';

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
