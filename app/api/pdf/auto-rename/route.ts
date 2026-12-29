import { suggestPdfFileName } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({
  type: 'auto-rename',
  convert: async (file) => [{ name: await suggestPdfFileName(file), data: file.buffer }],
});
