import { describe, test, expect } from 'bun:test';
import { runChain, AllProvidersFailedError } from './router';
import type { ProviderChainEntry } from './types';

describe('runChain', () => {
  test('returns the first successful provider result', async () => {
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async () => { throw new Error('nope'); } },
      { name: 'b', kind: 'managed', run: async (input) => ({ data: input.toUpperCase(), provider: 'b', costEstimate: 0 }) },
    ];
    const result = await runChain(chain, 'hi');
    expect(result.provider).toBe('b');
    expect(result.data).toBe('HI');
  });

  test('does not call later providers once one succeeds', async () => {
    let calledC = false;
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async (input) => ({ data: input, provider: 'a', costEstimate: 0 }) },
      { name: 'c', kind: 'managed', run: async (input) => { calledC = true; return { data: input, provider: 'c', costEstimate: 0 }; } },
    ];
    await runChain(chain, 'hi');
    expect(calledC).toBe(false);
  });

  test('throws AllProvidersFailedError listing every attempt when all fail', async () => {
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async () => { throw new Error('boom-a'); } },
      { name: 'b', kind: 'managed', run: async () => { throw new Error('boom-b'); } },
    ];
    await expect(runChain(chain, 'hi')).rejects.toBeInstanceOf(AllProvidersFailedError);
    try {
      await runChain(chain, 'hi');
    } catch (err) {
      expect((err as AllProvidersFailedError).attempts).toEqual([
        { name: 'a', error: 'boom-a' },
        { name: 'b', error: 'boom-b' },
      ]);
    }
  });
});
