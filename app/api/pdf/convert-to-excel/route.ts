import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

// Table extraction (Tabula) per page, one sheet per detected table — not a generic PDF->Excel
// converter. A PDF with no tabular structure legitimately produces a near-empty workbook.
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const pageNumbers = (formData.get('pageNumbers') as string | null)?.trim() || 'all';
  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'convert-to-excel',
    outputContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    outputName: (name) => replaceExtension(name, 'xlsx'),
    convertOne: (file) => stirling.convertToExcel(file, pageNumbers),
  });
}
