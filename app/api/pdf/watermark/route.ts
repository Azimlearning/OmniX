import { watermark } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const words = text(form, 'watermarkText');
  if (!words) throw new BadRequest('Type the watermark text.');
  return { type: 'watermark', convert: (file) => watermark(file, words) };
});
