import { NextRequest, NextResponse } from 'next/server';
import { multiPageLayout } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const columns = Number(formData.get('columns'));
  const rows = Number(formData.get('rows'));
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns * rows > 16) return NextResponse.json({ error: 'Choose 1–16 pages per sheet.' }, { status: 400 });
  return handleBatchConversion(formData, { jobType: 'multi-page-layout', outputContentType: 'application/pdf', outputName: (name) => name, convertOne: (file) => multiPageLayout(file, columns, rows) });
}
