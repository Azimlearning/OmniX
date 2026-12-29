import { addBlankPages } from '@/lib/boas-pdf';
import { number, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const count = number(form, 'count', 'Number of blank pages', { min: 1, max: 100, integer: true });
  const afterPage = text(form, 'afterPage') ? number(form, 'afterPage', 'Insert after page', { min: 0, max: 100_000, integer: true }) : undefined;
  return { type: 'add-blank-pages', convert: (file) => addBlankPages(file, count, afterPage) };
});
