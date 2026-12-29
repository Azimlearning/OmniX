import { NextRequest } from 'next/server';
import { analyzeDocumentChain } from '@/config/providers';
import { badRequest, runPdfJob } from '@/lib/pdf/route-helpers';
import { runChain } from '@/lib/providers/router';
import { apiCallLedger } from '@/lib/repository/ledger';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { text?: unknown; instruction?: unknown } | null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const instruction = typeof body?.instruction === 'string' ? body.instruction.trim() : '';
  if (!text || !instruction) return badRequest('Paste some text and say what to do with it.');

  return runPdfJob('analyze', async (jobId) => {
    const result = await runChain(analyzeDocumentChain, { text, instruction }, { onAttempt: apiCallLedger(jobId, 'pdf.analyze') });
    return { provider: result.provider, costEstimate: result.costEstimate, body: { result: result.data } };
  });
}
