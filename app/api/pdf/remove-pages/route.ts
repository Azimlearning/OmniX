import { removePages } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const pages = text(form, 'pages');
  if (!pages) throw new BadRequest('Type the pages to remove, for example 1,3-5.');
  return { type: 'remove-pages', convert: (file) => removePages(file, pages) };
});
