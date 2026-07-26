import { NextRequest, NextResponse } from 'next/server';
import { addBlankPages } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const count = Number(formData.get('count'));
  const after = String(formData.get('afterPage') ?? '').trim();
  const afterPage = after ? Number(after) : undefined;
  if (!Number.isInteger(count) || count < 1 || count > 100 || (afterPage !== undefined && (!Number.isInteger(afterPage) || afterPage < 0))) {
    return NextResponse.json({ error: 'Count must be 1–100; after-page must be a non-negative page number.' }, { status: 400 });
  }
  return handleBatchConversion(formData, { jobType: 'add-blank-pages', outputContentType: 'application/pdf', outputName: (name) => name, convertOne: (file) => addBlankPages(file, count, afterPage) });
}
