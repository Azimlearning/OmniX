import { ocrPdf, pdfToDocx } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const scanned = text(form, 'ocr') === 'true';
  return {
    type: 'convert-to-word',
    outputName: (name) => replaceExtension(name, 'docx'),
    convert: async (file) => pdfToDocx(scanned ? { ...file, buffer: await ocrPdf(file) } : file),
  };
});
