import { SWAP_PROMPT } from '@/lib/face/swap-prompt';
import type { ProviderChainEntry, ProviderResult } from '@/lib/providers/types';
import { anthropicAnalyzeDocument } from '@/lib/providers/anthropic';
import { geminiGenerateImage, type GenerateImageInput } from '@/lib/providers/gemini';
import { openaiGenerateImage } from '@/lib/providers/openai-image';
import { openaiTranscribe, type TranscribeInput } from '@/lib/providers/openai-whisper';
import { falGenerateVideo, type GenerateVideoInput } from '@/lib/providers/fal';
import { runpodGenerateImage } from '@/lib/providers/runpod';
import { hfGenerateImage } from '@/lib/providers/huggingface';
import { falSwapFace, type SwapFaceInput } from '@/lib/providers/fal-faceswap';
import { falSwapFaceVideo, type SwapFaceVideoInput } from '@/lib/providers/fal-video-faceswap';
import { runpodSwapFaceVideo } from '@/lib/providers/runpod-face';

export const analyzeDocumentChain: ProviderChainEntry<{ text: string; instruction: string }, string>[] = [
  { name: 'anthropic-claude-haiku', kind: 'managed', run: anthropicAnalyzeDocument },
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
  { name: 'gemini-3.1-flash-lite-image', kind: 'managed', run: geminiGenerateImage },
  { name: 'openai-gpt-image-2.5-flare', kind: 'managed', run: openaiGenerateImage },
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

// Photo face swap (ADR-039). No service we use still sells a dedicated photo swap, so general photo
// editors do it from two photos and one fixed instruction. The route enforces consent and the AI label
// before and after this chain (ADR-007), whichever entry answers.
const editorSwap = (edit: (input: GenerateImageInput) => Promise<ProviderResult<Buffer>>) => ({ sourceFaceImage, targetImage }: SwapFaceInput) =>
  edit({ prompt: SWAP_PROMPT, sourceImage: targetImage, extraImages: [sourceFaceImage] });

export const swapFaceChain: ProviderChainEntry<SwapFaceInput, Buffer>[] = [
  { name: 'gemini-3.1-flash-lite-image', kind: 'managed', run: editorSwap(geminiGenerateImage) },
  { name: 'fal-seedream-edit', kind: 'managed', run: falSwapFace },
  { name: 'openai-gpt-image-2.5-flare', kind: 'managed', run: editorSwap(openaiGenerateImage) },
];

// P4 Stage C. The managed PixVerse route is first; the separate RunPod FaceFusion worker is the
// GPU fallback or can be selected alone through filterChainByForce(..., 'gpu'). Both return bytes
// to the route, which applies the same visible watermark and consent boundary independent of lane.
export const swapFaceVideoChain: ProviderChainEntry<SwapFaceVideoInput, Buffer>[] = [
  { name: 'fal-pixverse-swap', kind: 'managed', run: falSwapFaceVideo },
  { name: 'runpod-facefusion', kind: 'gpu', run: runpodSwapFaceVideo },
];

type CatalogEntry = { name: string; kind: 'managed' | 'gpu' | 'local'; configured: boolean };
const configured = (name: string) => {
  if (name === 'anthropic-claude-haiku') return !!process.env.ANTHROPIC_API_KEY;
  if (name === 'gemini-3.1-flash-lite-image') return !!process.env.GEMINI_API_KEY;
  if (name === 'openai-gpt-image-2.5-flare' || name === 'openai-whisper') return !!process.env.OPENAI_API_KEY;
  if (name === 'huggingface') return !!process.env.HF_TOKEN;
  if (name === 'runpod-comfyui-flux') return !!process.env.RUNPOD_API_KEY && !!process.env.RUNPOD_IMAGE_ENDPOINT_ID;
  if (name === 'runpod-facefusion') return !!process.env.RUNPOD_API_KEY && !!process.env.RUNPOD_FACE_ENDPOINT_ID;
  if (name.startsWith('fal-')) return !!process.env.FAL_KEY;
  return true;
};
const catalog = (feature: string, chain: readonly { name: string; kind: CatalogEntry['kind'] }[]) => ({
  feature,
  entries: chain.map((entry) => ({ ...entry, configured: configured(entry.name) })),
});

// This derives the dashboard from the actual executable chains above; it is never a second copy of
// routing order. Secrets are represented only by an environment-variable presence boolean.
export const providerChainCatalog = [
  catalog('PDF analysis', analyzeDocumentChain),
  catalog('Image generation', generateImageChain),
  catalog('Video generation', generateVideoChain),
  catalog('Transcription', transcribeChain),
  catalog('Photo face swap', swapFaceChain),
  catalog('Video face swap', swapFaceVideoChain),
];
