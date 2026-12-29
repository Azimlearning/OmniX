import { adjustColours } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const brightness = number(form, 'brightness', 'Brightness', { min: -100, max: 100, fallback: 0 });
  const contrast = number(form, 'contrast', 'Contrast', { min: 0, max: 100, fallback: 0 });
  return { type: 'adjust-colours', convert: (file) => adjustColours(file, { brightness, contrast }) };
});
