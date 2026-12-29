import { reorder } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const order = text(form, 'pageNumbers').split(',').map((page) => Number(page.trim() || NaN));
  if (!order.every(Number.isInteger)) throw new BadRequest('Give the new page order as numbers, for example 3,1,2.');
  return { type: 'reorder', convert: (file) => reorder(file, order) };
});
