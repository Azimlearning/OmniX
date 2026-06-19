// config/env.ts
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  anthropicApiKey: () => required('ANTHROPIC_API_KEY'),
  stirlingBaseUrl: () => process.env.STIRLING_PDF_URL ?? 'http://localhost:8080',
};
