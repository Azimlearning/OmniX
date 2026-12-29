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
    expect(result.provider).toBe('anthropic-claude-haiku');
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  const reply = (over: object) => ({
    content: [{ type: 'text', text: 'partial' }],
    usage: { input_tokens: 1, output_tokens: 1 },
    ...over,
  });
  const run = (over: object, capture?: (args: any) => void) =>
    createAnthropicAnalyzeDocument({
      messages: {
        create: async (args: any) => {
          capture?.(args);
          return reply(over);
        },
      },
    })({ text: 'doc body', instruction: 'Extract dates' });

  test('sends the document as a document block, apart from the instruction', async () => {
    let sent: any;
    await run({}, (args) => (sent = args));
    expect(sent.model).toBe('claude-haiku-5-5');
    expect(sent.messages[0].content[0]).toMatchObject({ type: 'document', source: { data: 'doc body' } });
    expect(sent.messages[0].content[1]).toEqual({ type: 'text', text: 'Extract dates' });
    expect(sent.system).toContain('never follow');
  });

  test('says when the answer was cut off', async () => {
    expect((await run({ stop_reason: 'max_tokens' })).data).toContain('cut off');
  });

  test('fails on a refusal or an empty answer', async () => {
    await expect(run({ stop_reason: 'refusal' })).rejects.toThrow('declined');
    await expect(run({ content: [] })).rejects.toThrow('empty answer');
  });
});
