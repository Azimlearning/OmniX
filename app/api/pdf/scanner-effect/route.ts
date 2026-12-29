import { scannerEffect } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const intensity = number(form, 'intensity', 'Strength', { min: 0, max: 100, fallback: 30 });
  return { type: 'scanner-effect', convert: (file) => scannerEffect(file, intensity) };
});
