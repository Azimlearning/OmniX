import { NextRequest, NextResponse } from 'next/server';
import { pdfToXlsx } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

// Table extraction (Tabula) per page, one sheet per detected table — not a generic PDF->Excel
// converter. A PDF with no tabular structure legitimately produces a near-empty workbook.
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-excel',
    outputContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    outputName: (name) => replaceExtension(name, 'xlsx'),
    convertOne: (file) => pdfToXlsx(file),
  });
}
