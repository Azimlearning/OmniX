import { NextRequest } from 'next/server';
import { analyzeDocumentChain } from '@/config/providers';
import { badRequest, runPdfJob } from '@/lib/pdf/route-helpers';
import { runChain } from '@/lib/providers/router';
import { apiCallLedger } from '@/lib/repository/ledger';
import { isVisitor } from '@/lib/visitor';
import { visitorAiRefusal } from '@/lib/visitor-budget';

const VISITOR_LETTERS = 40_000;

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { text?: unknown; instruction?: unknown } | null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const instruction = typeof body?.instruction === 'string' ? body.instruction.trim() : '';
  if (!text || !instruction) return badRequest('Paste some text and say what to do with it.');

  // A visitor's text is kept short enough that its price is known in advance.
  if ((await isVisitor()) && text.length + instruction.length > VISITOR_LETTERS) return badRequest(`Use up to ${VISITOR_LETTERS.toLocaleString('en')} letters at a time.`);
  const refusal = await visitorAiRefusal(0.02);
  if (refusal) return refusal;

  return runPdfJob('analyze', async (jobId) => {
    const result = await runChain(analyzeDocumentChain, { text, instruction }, { onAttempt: apiCallLedger(jobId, 'pdf.analyze') });
    return { provider: result.provider, costEstimate: result.costEstimate, body: { result: result.data } };
  });
}
