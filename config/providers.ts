import type { ProviderChainEntry } from '@/lib/providers/types';
import { anthropicAnalyzeDocument } from '@/lib/providers/anthropic';
import { geminiGenerateImage, type GenerateImageInput } from '@/lib/providers/gemini';
import { openaiGenerateImage } from '@/lib/providers/openai-image';

export const analyzeDocumentChain: ProviderChainEntry<{ text: string; instruction: string }, string>[] = [
  { name: 'anthropic-claude-sonnet', kind: 'managed', run: anthropicAnalyzeDocument },
  // TODO acquire: OpenAI GPT fallback, OpenRouter cheap-text last resort — PRD §4.3.
  // Add entries here when those API keys are acquired; runChain (Task 7) needs no changes.
];

// Order per PRD D-04: Nano Banana (cheap, strong at edits) primary, gpt-image fallback.
// fal.ai/OpenRouter/Cloud-GPU entries (PRD §4.3 full chain) are deferred to P3.5 — not needed
// until the managed-API pair is proven end-to-end.
export const generateImageChain: ProviderChainEntry<GenerateImageInput, Buffer>[] = [
  { name: 'gemini-2.5-flash-image', kind: 'managed', run: geminiGenerateImage },
  { name: 'openai-gpt-image-1', kind: 'managed', run: openaiGenerateImage },
];
