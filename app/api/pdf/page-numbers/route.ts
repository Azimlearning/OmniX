import { addPageNumbers } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const position = number(form, 'position', 'Position', { min: 1, max: 9, fallback: 8, integer: true });
  const first = number(form, 'startingNumber', 'First number', { min: 0, max: 1_000_000, fallback: 1, integer: true });
  return { type: 'page-numbers', convert: (file) => addPageNumbers(file, first, position) };
});
