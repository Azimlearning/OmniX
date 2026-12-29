import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_PROMPT_LENGTH = 4000;

export const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

/** True when the declared body size is already too big to be worth buffering. */
export const bodyTooLarge = (req: NextRequest, limit: number) => Number(req.headers.get('content-length') ?? 0) > limit;

/** Trimmed prompt, or a sentence explaining why it was refused. */
export function readPrompt(value: unknown): { prompt: string } | { error: string } {
  const prompt = typeof value === 'string' ? value.trim() : '';
  if (!prompt) return { error: 'Enter a prompt.' };
  if (prompt.length > MAX_PROMPT_LENGTH) return { error: `Keep the prompt under ${MAX_PROMPT_LENGTH} characters.` };
  return { prompt };
}

/** Decide the type from the bytes, never from the file name or a declared content type. */
export async function detectImage(data: Buffer): Promise<{ ext: string; mimeType: string } | null> {
  try {
    const { format } = await sharp(data).metadata();
    if (format === 'png') return { ext: 'png', mimeType: 'image/png' };
    if (format === 'jpeg') return { ext: 'jpg', mimeType: 'image/jpeg' };
    if (format === 'webp') return { ext: 'webp', mimeType: 'image/webp' };
    return null;
  } catch {
    return null;
  }
}
