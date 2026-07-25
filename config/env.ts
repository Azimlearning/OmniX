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

  // P3.5 Cloud-GPU lane (RunPod Serverless, ADR-017). All optional — the GPU chain entry is inert
  // until a key + endpoint id are set (acquire later, same posture as FAL_KEY). The endpoint id is
  // per-function (image here; video/face get their own later). The per-second rate is the GPU tier's
  // RunPod price used only for a ledger cost estimate; default ~ a mid-tier 24GB card.
  runpodApiKey: () => process.env.RUNPOD_API_KEY,
  runpodImageEndpointId: () => process.env.RUNPOD_IMAGE_ENDPOINT_ID,
  // P4 Stage C. This endpoint is intentionally separate from the ComfyUI image endpoint because
  // FaceFusion needs a purpose-built worker contract (see lib/providers/runpod-face.ts).
  runpodFaceEndpointId: () => process.env.RUNPOD_FACE_ENDPOINT_ID,
  runpodRatePerSecond: () => Number(process.env.RUNPOD_RATE_PER_SECOND ?? '0.0004'),

  // Hugging Face Inference (managed image fallback). Token gates the path; model is overridable.
  hfToken: () => process.env.HF_TOKEN,
  hfImageModel: () => process.env.HF_IMAGE_MODEL ?? 'black-forest-labs/FLUX.1-schnell',

  // Deployment adapters. Kept optional so a fresh local checkout needs no cloud account.
  storageMode: () => process.env.OMNIX_STORAGE_MODE ?? 'local',
  dbMode: () => process.env.OMNIX_DB_MODE ?? 'local',
  workerSigningSecret: () => process.env.OMNIX_WORKER_SIGNING_SECRET,
};
