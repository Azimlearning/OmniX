import { describe, test, expect } from 'bun:test';
import { createOpenAIWhisper } from './openai-whisper';

describe('createOpenAIWhisper', () => {
  test('returns the SRT string and asks the API for srt format', async () => {
    let capturedArgs: any;
    const fakeClient = {
      audio: {
        transcriptions: {
          create: async (args: any) => {
            capturedArgs = args;
            return '1\n00:00:00,000 --> 00:00:01,000\nhello\n';
          },
        },
      },
    };
    const transcribe = createOpenAIWhisper(fakeClient as any);
    const result = await transcribe({ audio: { data: Buffer.from('fake'), name: 'a.mp3', mimeType: 'audio/mpeg' } });

    expect(result.provider).toBe('openai-whisper');
    expect(result.data).toContain('hello');
    expect(capturedArgs.response_format).toBe('srt');
    expect(capturedArgs.model).toBe('whisper-1');
  });

  test('computes cost from duration when provided, else 0', async () => {
    const fakeClient = { audio: { transcriptions: { create: async () => 'srt' } } };
    const transcribe = createOpenAIWhisper(fakeClient as any);

    const withDuration = await transcribe({
      audio: { data: Buffer.from('x'), name: 'a.mp3', mimeType: 'audio/mpeg' },
      durationSeconds: 120,
    });
    expect(withDuration.costEstimate).toBeCloseTo(0.012, 5); // 2 min * $0.006

    const noDuration = await transcribe({ audio: { data: Buffer.from('x'), name: 'a.mp3', mimeType: 'audio/mpeg' } });
    expect(noDuration.costEstimate).toBe(0);
  });

  test('throws when the transcript is empty', async () => {
    const fakeClient = { audio: { transcriptions: { create: async () => '' } } };
    const transcribe = createOpenAIWhisper(fakeClient as any);
    await expect(
      transcribe({ audio: { data: Buffer.from('x'), name: 'a.mp3', mimeType: 'audio/mpeg' } })
    ).rejects.toThrow('no transcript');
  });
});
