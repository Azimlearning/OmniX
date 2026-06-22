// config/env.ts
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  anthropicApiKey: () => required('ANTHROPIC_API_KEY'),
  geminiApiKey: () => required('GEMINI_API_KEY'),
  openaiApiKey: () => required('OPENAI_API_KEY'),
  falKey: () => required('FAL_KEY'),
  stirlingBaseUrl: () => process.env.STIRLING_PDF_URL ?? 'http://localhost:8080',
  // Optional explicit path to the ffmpeg binary; undefined → fluent-ffmpeg resolves it from PATH.
  ffmpegPath: () => process.env.FFMPEG_PATH,
  // Where this Next.js instance is reachable from itself — Playwright (lib/motionforge/renderer.ts)
  // navigates here to screenshot the render-target route. Same process, so localhost is correct.
  baseUrl: () => process.env.OMNIX_BASE_URL ?? 'http://localhost:3000',
};
