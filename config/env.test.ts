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

describe('env.stirlingBaseUrl', () => {
  const original = process.env.STIRLING_PDF_URL;
  afterEach(() => {
    if (original === undefined) delete process.env.STIRLING_PDF_URL;
    else process.env.STIRLING_PDF_URL = original;
  });

  test('defaults to http://localhost:8080 when unset', () => {
    delete process.env.STIRLING_PDF_URL;
    expect(env.stirlingBaseUrl()).toBe('http://localhost:8080');
  });

  test('uses STIRLING_PDF_URL when set', () => {
    process.env.STIRLING_PDF_URL = 'http://example.com';
    expect(env.stirlingBaseUrl()).toBe('http://example.com');
  });
});
