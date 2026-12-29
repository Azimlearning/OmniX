import { parsePageRange, pdfToXlsx } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const range = text(form, 'pageNumbers');
  const pages = !range || /^all$/i.test(range) ? undefined : (total: number) => parsePageRange(range, total);
  return { type: 'convert-to-excel', outputName: (name) => replaceExtension(name, 'xlsx'), convert: (file) => pdfToXlsx(file, pages) };
});
