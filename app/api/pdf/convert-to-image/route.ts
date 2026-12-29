import { pdfToImages, type ImageFormat } from '@/lib/boas-pdf';
import { BadRequest, number, pdfRoute, text } from '@/lib/pdf/route-helpers';

const FORMATS: readonly string[] = ['png', 'jpeg', 'webp'] satisfies ImageFormat[];

export const POST = pdfRoute((form) => {
  const format = text(form, 'format') || 'png';
  if (!FORMATS.includes(format)) throw new BadRequest('Choose PNG, JPEG or WebP.');
  const dpi = number(form, 'dpi', 'Resolution', { min: 36, max: 600, fallback: 150 });
  return { type: 'convert-to-image', convert: (file) => pdfToImages(file, { format: format as ImageFormat, dpi }) };
});
