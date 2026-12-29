import { ocrPdf, pdfToPptx } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const scanned = text(form, 'ocr') === 'true';
  return {
    type: 'convert-to-powerpoint',
    outputName: (name) => replaceExtension(name, 'pptx'),
    convert: async (file) => pdfToPptx(scanned ? { ...file, buffer: await ocrPdf(file) } : file),
  };
});
