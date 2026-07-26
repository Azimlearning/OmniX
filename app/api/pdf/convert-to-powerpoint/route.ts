import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient, type StirlingFile } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const ocrFirst = formData.get('ocr') === 'true';
  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'convert-to-powerpoint',
    outputContentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    outputName: (name) => replaceExtension(name, 'pptx'),
    convertOne: async (file: StirlingFile) => {
      const source = ocrFirst ? { name: file.name, buffer: await stirling.ocr(file) } : file;
      return stirling.convertToPresentation(source);
    },
  });
}
