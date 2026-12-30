import sharp from 'sharp';
import { analyzeDocumentChain, generateImageChain, swapFaceChain, transcribeChain } from '@/config/providers';
import type { ProviderResult } from './types';

/** The smallest useful request to each paid service, to find out whether its key and credit work. */
export const SERVICE_CHECKS = [
  { id: 'claude', name: 'Claude (questions about documents)', cost: 'under 1¢' },
  { id: 'gemini', name: 'Gemini (pictures and face swap)', cost: 'about 3¢' },
  { id: 'openai', name: 'OpenAI (backup for pictures)', cost: 'about 1¢' },
  { id: 'whisper', name: 'OpenAI (captions)', cost: 'under 1¢' },
  { id: 'huggingface', name: 'Hugging Face (backup for pictures)', cost: 'under 1¢' },
  { id: 'fal', name: 'fal.ai (AI video, backup for face swap)', cost: 'about 3¢' },
] as const;

export type ServiceId = (typeof SERVICE_CHECKS)[number]['id'];

// Two simple drawings, so the check never needs a photo of anyone.
async function drawing(shirt: string, hair: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#dfe6ee"/>
    <rect x="262" y="760" width="500" height="264" fill="${shirt}"/><circle cx="512" cy="420" r="250" fill="${hair}"/><circle cx="512" cy="470" r="215" fill="#e8b98f"/>
    <circle cx="430" cy="450" r="22"/><circle cx="594" cy="450" r="22"/><path d="M420 570q92 70 184 0" stroke="#000" stroke-width="16" fill="none"/></svg>`;
  return { mimeType: 'image/png', data: (await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64') };
}

// One second of quiet tone is enough for the caption service to accept or refuse the key.
export function tone(): Buffer {
  const rate = 16_000;
  const wav = Buffer.alloc(44 + rate * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + rate * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(rate * 2, 40);
  for (let i = 0; i < rate; i++) wav.writeInt16LE(Math.round(Math.sin((i / rate) * 440 * 2 * Math.PI) * 3000), 44 + i * 2);
  return wav;
}

const picture = (name: string) => () =>
  generateImageChain.find((entry) => entry.name.startsWith(name))!.run({ prompt: 'A single red apple on a plain white table, simple photo' });

const RUN: Record<ServiceId, () => Promise<ProviderResult<unknown>>> = {
  claude: () => analyzeDocumentChain[0].run({ text: 'The meeting is on Monday in room 4.', instruction: 'Which room? One word.' }),
  gemini: picture('gemini'),
  openai: picture('openai'),
  huggingface: picture('huggingface'),
  whisper: () => transcribeChain[0].run({ audio: { data: tone(), name: 'tone.wav', mimeType: 'audio/wav' }, durationSeconds: 1 }),
  fal: async () =>
    swapFaceChain.find((entry) => entry.name.startsWith('fal'))!.run({
      sourceFaceImage: await drawing('#c0392b', '#222'),
      targetImage: await drawing('#2c6fbb', '#b5651d'),
    }),
};

export const isServiceId = (id: unknown): id is ServiceId => SERVICE_CHECKS.some((check) => check.id === id);
export const checkService = (id: ServiceId): Promise<ProviderResult<unknown>> => RUN[id]();
