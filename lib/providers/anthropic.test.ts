import { describe, test, expect } from 'bun:test';
import { createAnthropicAnalyzeDocument } from './anthropic';

describe('createAnthropicAnalyzeDocument', () => {
  test('extracts the text block and computes a cost estimate from token usage', async () => {
    const fakeClient = {
      messages: {
        create: async () => ({
          content: [{ type: 'text', text: 'Summary: hello' }],
          usage: { input_tokens: 1000, output_tokens: 100 },
        }),
      },
    };
    const analyze = createAnthropicAnalyzeDocument(fakeClient as any);
    const result = await analyze({ text: 'hello world', instruction: 'Summarize' });

    expect(result.data).toBe('Summary: hello');
    expect(result.provider).toBe('anthropic-claude-sonnet');
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('passes the instruction and text into the prompt', async () => {
    let capturedMessages: any;
    const fakeClient = {
      messages: {
        create: async (args: any) => {
          capturedMessages = args.messages;
          return { content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1, output_tokens: 1 } };
        },
      },
    };
    const analyze = createAnthropicAnalyzeDocument(fakeClient as any);
    await analyze({ text: 'doc body', instruction: 'Extract dates' });

    expect(capturedMessages[0].content).toContain('Extract dates');
    expect(capturedMessages[0].content).toContain('doc body');
  });
});
