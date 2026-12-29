import { describe, test, expect } from 'bun:test';
import { runChain, AllProvidersFailedError, filterChainByForce } from './router';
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

describe('runChain onAttempt', () => {
  test('reports failed attempts and the winner, in order', async () => {
    const seen: unknown[] = [];
    await runChain<string, string>(
      [
        { name: 'a', kind: 'managed', run: async () => { throw new Error('nope'); } },
        { name: 'b', kind: 'managed', run: async (data) => ({ data, provider: 'b:model', costEstimate: 0.02 }) },
      ],
      'hi',
      { onAttempt: (attempt) => { seen.push(attempt); } }
    );
    expect(seen).toEqual([
      { provider: 'a', success: false },
      { provider: 'b:model', success: true, costEstimate: 0.02 },
    ]);
  });
});

describe('filterChainByForce', () => {
  const chain: ProviderChainEntry<string, string>[] = [
    { name: 'managed-1', kind: 'managed', run: async (i) => ({ data: i, provider: 'managed-1', costEstimate: 0 }) },
    { name: 'managed-2', kind: 'managed', run: async (i) => ({ data: i, provider: 'managed-2', costEstimate: 0 }) },
    { name: 'runpod', kind: 'gpu', run: async (i) => ({ data: i, provider: 'runpod', costEstimate: 0 }) },
    { name: 'local-comfy', kind: 'local', run: async (i) => ({ data: i, provider: 'local-comfy', costEstimate: 0 }) },
  ];

  test('returns the chain unchanged (same order) when force is undefined', () => {
    const result = filterChainByForce(chain, undefined);
    expect(result).toBe(chain); // identity — default path is byte-for-byte unchanged
  });

  test("force:'gpu' keeps only gpu entries", () => {
    expect(filterChainByForce(chain, 'gpu').map((e) => e.name)).toEqual(['runpod']);
  });

  test("force:'local' keeps only local entries", () => {
    expect(filterChainByForce(chain, 'local').map((e) => e.name)).toEqual(['local-comfy']);
  });

  test("force:'gpu' on a managed-only chain returns [], which runChain rejects cleanly", async () => {
    const managedOnly: ProviderChainEntry<string, string>[] = [
      { name: 'managed-1', kind: 'managed', run: async (i) => ({ data: i, provider: 'managed-1', costEstimate: 0 }) },
    ];
    const filtered = filterChainByForce(managedOnly, 'gpu');
    expect(filtered).toEqual([]);
    await expect(runChain(filtered, 'hi')).rejects.toBeInstanceOf(AllProvidersFailedError);
  });
});
