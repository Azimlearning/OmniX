import OpenAI from 'openai';
import type { ProviderResult } from './types';
import { requireKey } from './guard';

// Whisper API bills $0.006 / minute of audio. We can only compute a real estimate when the caller
// knows the duration; otherwise we report 0 and let the UI show "—". Not used for billing, just a
// heads-up (same posture as the image cost constants). Verified against openai.com/api/pricing.
const COST_PER_MINUTE = 0.006;
// The API rejects larger uploads. whisper-1 shuts down on February 26, 2027; it is kept for now
// because its replacements do not return SRT.
const MAX_BYTES = 25 * 1024 * 1024;

type TranscriptionsClient = {
  audio: { transcriptions: { create: (args: any) => Promise<any> } };
};

export interface TranscribeInput {
  audio: { data: Buffer; name: string; mimeType: string };
  durationSeconds?: number;
}

export function createOpenAIWhisper(client: TranscriptionsClient) {
  return async function transcribe(input: TranscribeInput): Promise<ProviderResult<string>> {
    if (input.audio.data.length > MAX_BYTES) {
      throw new Error('The audio is larger than the 25 MB limit for transcription');
    }
    const response = await client.audio.transcriptions.create({
      model: 'whisper-1',
      file: new File([Uint8Array.from(input.audio.data)], input.audio.name, { type: input.audio.mimeType }),
      // SRT so the output drops straight into the burn-subtitles route.
      response_format: 'srt',
    });

    // With response_format:'srt' the API returns the SRT document as a plain string; guard for the
    // SDK ever handing back an object instead.
    const srt = typeof response === 'string' ? response : (response?.text ?? '');
    if (!srt) {
      throw new Error('Whisper response contained no transcript');
    }

    const costEstimate = input.durationSeconds ? (input.durationSeconds / 60) * COST_PER_MINUTE : 0;
    return { data: srt, provider: 'openai-whisper', costEstimate };
  };
}

// Lazy client construction — same reason as openai-image.ts: the OpenAI constructor validates eagerly
// and would throw under `bun test` where OPENAI_API_KEY is intentionally unset.
let cachedClient: OpenAI | undefined;
function realClient(): TranscriptionsClient {
  cachedClient ??= new OpenAI({ apiKey: requireKey('OPENAI_API_KEY'), timeout: 300_000, maxRetries: 1 });
  return cachedClient;
}

export const openaiTranscribe = createOpenAIWhisper({
  audio: { transcriptions: { create: async (args) => realClient().audio.transcriptions.create(args) } },
});
