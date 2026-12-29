import { extractPages } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const pages = text(form, 'pages');
  if (!pages) throw new BadRequest('Type the pages to keep, for example 1,3-5.');
  return { type: 'extract-pages', convert: (file) => extractPages(file, pages) };
});
