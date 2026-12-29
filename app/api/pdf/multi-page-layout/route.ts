import { multiPageLayout } from '@/lib/boas-pdf';
import { BadRequest, number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const columns = number(form, 'columns', 'Columns', { min: 1, max: 16, fallback: 2, integer: true });
  const rows = number(form, 'rows', 'Rows', { min: 1, max: 16, fallback: 2, integer: true });
  if (columns * rows > 16) throw new BadRequest('Choose up to 16 pages for each sheet.');
  return { type: 'multi-page-layout', convert: (file) => multiPageLayout(file, columns, rows) };
});
