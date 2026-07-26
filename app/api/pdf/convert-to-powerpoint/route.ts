import { NextRequest, NextResponse } from 'next/server';
import { BoasCapabilityError, extractText, pdfToPptx } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const ocrFirst = formData.get('ocr') === 'true';

  return handleBatchConversion(formData, {
    jobType: 'convert-to-powerpoint',
    outputContentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    outputName: (name) => replaceExtension(name, 'pptx'),
    convertOne: async (file) => {
      if (ocrFirst && !(await extractText(file)).trim()) {
        throw new BoasCapabilityError('OCR for scanned/image-only PDFs');
      }
      return pdfToPptx(file);
    },
  });
}
