import { scalePages } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const percent = number(form, 'percent', 'Scale', { min: 10, max: 200 });
  return { type: 'scale-pages', convert: (file) => scalePages(file, percent / 100) };
});
