import type { ProviderChainEntry } from '@/lib/providers/types';
import { anthropicAnalyzeDocument } from '@/lib/providers/anthropic';
import { geminiGenerateImage, type GenerateImageInput } from '@/lib/providers/gemini';
import { openaiGenerateImage } from '@/lib/providers/openai-image';
import { openaiTranscribe, type TranscribeInput } from '@/lib/providers/openai-whisper';
import { falGenerateVideo, type GenerateVideoInput } from '@/lib/providers/fal';
import { runpodGenerateImage } from '@/lib/providers/runpod';
import { hfGenerateImage } from '@/lib/providers/huggingface';
import { falSwapFace, type SwapFaceInput } from '@/lib/providers/fal-faceswap';

export const analyzeDocumentChain: ProviderChainEntry<{ text: string; instruction: string }, string>[] = [
  { name: 'anthropic-claude-sonnet', kind: 'managed', run: anthropicAnalyzeDocument },
  // TODO acquire: OpenAI GPT fallback, OpenRouter cheap-text last resort — PRD §4.3.
  // Add entries here when those API keys are acquired; runChain (Task 7) needs no changes.
];

// Order per PRD D-04: Nano Banana (cheap, strong at edits) primary, gpt-image fallback. The RunPod
// Cloud-GPU lane (P3.5, ADR-017) is appended LAST as the unrestricted last-resort — it only runs when
// the managed pair fails, or when the route forces the GPU lane via force:'gpu' (filterChainByForce).
// The entry is inert without RUNPOD_API_KEY + RUNPOD_IMAGE_ENDPOINT_ID: runpodGenerateImage throws a
// clear "not configured" error, so the default managed path is unaffected and a forced-GPU call fails
// usefully rather than cryptically.
export const generateImageChain: ProviderChainEntry<GenerateImageInput, Buffer>[] = [
  { name: 'gemini-2.5-flash-image', kind: 'managed', run: geminiGenerateImage },
  { name: 'openai-gpt-image-1', kind: 'managed', run: openaiGenerateImage },
  // Hugging Face Inference (text-to-image) — a cheap managed fallback that also reaches open-weight
  // models (FLUX/SDXL). Inert without HF_TOKEN. Throws on edit requests (source image) so those fall
  // through to the edit-capable providers above. Sits before the per-second GPU lane.
  { name: 'huggingface', kind: 'managed', run: hfGenerateImage },
  { name: 'runpod-comfyui-flux', kind: 'gpu', run: runpodGenerateImage },
];

// P3 Video. Transcription reuses the existing OpenAI key (Whisper). fal wizper is a deferred fallback.
export const transcribeChain: ProviderChainEntry<TranscribeInput, string>[] = [
  { name: 'openai-whisper', kind: 'managed', run: openaiTranscribe },
  // TODO acquire: fal.ai 'wizper' as a fallback transcription path.
];

// Video generation goes through fal.ai (cheap default). Higgsfield and the Cloud-GPU Wan lane (P3.5)
// are deferred — add entries here when those keys/lanes exist; runChain needs no changes.
export const generateVideoChain: ProviderChainEntry<GenerateVideoInput, Buffer>[] = [
  { name: 'fal-ai', kind: 'managed', run: falGenerateVideo },
  // TODO acquire: Higgsfield (premium), then Cloud-GPU Wan (P3.5).
];

// P4 Stage B (ADR-019). fal-ai/face-swap's exact schema is ASSUMED/unverified (see fal-faceswap.ts) —
// the PRD's originally-cited fallback (easel-ai/advanced-face-swap) is now confirmed deprecated. The
// route (app/api/face/swap) enforces the consent + watermark safety boundary BEFORE this chain ever
// runs (ADR-007/D-10/D-15/D-16) — that gate lives in the route, not here, since it's a refusal
// decision, not a provider concern. Cloud-GPU FaceFusion (the P3.5 `gpu` lane) is Stage C, deferred.
export const swapFaceChain: ProviderChainEntry<SwapFaceInput, Buffer>[] = [
  { name: 'fal-faceswap', kind: 'managed', run: falSwapFace },
  // TODO (P4 Stage C): Cloud-GPU FaceFusion (RunPod) as the unrestricted/longer-job fallback.
];
