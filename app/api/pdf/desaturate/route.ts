import { desaturatePdf } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const strength = number(form, 'strength', 'Strength', { min: 0, max: 100, fallback: 100 });
  return { type: 'desaturate', convert: (file) => desaturatePdf(file, strength) };
});
