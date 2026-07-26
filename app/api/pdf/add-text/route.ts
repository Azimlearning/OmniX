import { NextRequest, NextResponse } from 'next/server';
import { addText } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

function optionalNumber(value: FormDataEntryValue | null, fallback: number) {
  const input = String(value ?? '').trim();
  return input ? Number(input) : fallback;
}

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const text = String(formData.get('text') ?? '');
  const x = optionalNumber(formData.get('x'), 36);
  const y = optionalNumber(formData.get('y'), 36);
  const size = optionalNumber(formData.get('size'), 12);
  if (!text.trim() || ![x, y, size].every(Number.isFinite)) return NextResponse.json({ error: 'Provide text and valid optional coordinates.' }, { status: 400 });
  return handleBatchConversion(formData, { jobType: 'add-text', outputContentType: 'application/pdf', outputName: (name) => name, convertOne: (file) => addText(file, text, { x, y, size }) });
}
