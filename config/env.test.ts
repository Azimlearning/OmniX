// config/env.test.ts
import { describe, test, expect, afterEach } from 'bun:test';
import { env } from './env';

describe('env.anthropicApiKey', () => {
  const original = process.env.ANTHROPIC_API_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = original;
  });

  test('throws a clear error when ANTHROPIC_API_KEY is missing', () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(() => env.anthropicApiKey()).toThrow('Missing required env var: ANTHROPIC_API_KEY');
  });

  test('returns the value when set', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-123';
    expect(env.anthropicApiKey()).toBe('sk-test-123');
  });
});
