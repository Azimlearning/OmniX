import type { ProviderChainEntry } from '@/lib/providers/types';
import { anthropicAnalyzeDocument } from '@/lib/providers/anthropic';

export const analyzeDocumentChain: ProviderChainEntry<{ text: string; instruction: string }, string>[] = [
  { name: 'anthropic-claude-sonnet', kind: 'managed', run: anthropicAnalyzeDocument },
  // TODO acquire: OpenAI GPT fallback, OpenRouter cheap-text last resort — PRD §4.3.
  // Add entries here when those API keys are acquired; runChain (Task 7) needs no changes.
];
