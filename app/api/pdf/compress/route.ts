import { compress } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const level = number(form, 'optimizeLevel', 'Level', { min: 1, max: 9, fallback: 5, integer: true });
  return { type: 'compress', convert: (file) => compress(file, level) };
});
