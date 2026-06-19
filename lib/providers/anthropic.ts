import Anthropic from '@anthropic-ai/sdk';
import type { ProviderResult } from './types';

// NOTE: placeholder per-token rate for the cost estimate shown in the UI — it is
// not used for billing, only as a rough heads-up. Check console.anthropic.com/settings/billing
// for current pricing before relying on it for budgeting.
const RATE_PER_MILLION_INPUT = 3;
const RATE_PER_MILLION_OUTPUT = 15;

type MessagesClient = { messages: { create: (args: any) => Promise<any> } };

export function createAnthropicAnalyzeDocument(client: MessagesClient) {
  return async function analyzeDocument(input: {
    text: string;
    instruction: string;
  }): Promise<ProviderResult<string>> {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: `${input.instruction}\n\n---\n\n${input.text}` }],
    });

    const data = message.content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('\n');

    const costEstimate =
      (message.usage.input_tokens / 1_000_000) * RATE_PER_MILLION_INPUT +
      (message.usage.output_tokens / 1_000_000) * RATE_PER_MILLION_OUTPUT;

    return { data, provider: 'anthropic-claude-sonnet', costEstimate };
  };
}

function realClient(): MessagesClient {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export const anthropicAnalyzeDocument = createAnthropicAnalyzeDocument(realClient());
