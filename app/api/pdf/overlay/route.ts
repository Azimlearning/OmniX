import { overlayPdf } from '@/lib/boas-pdf';
import { number, oneUpload, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute(async (form) => {
  const opacity = number(form, 'opacity', 'Opacity', { min: 0, max: 100, fallback: 100 }) / 100;
  const overlay = await oneUpload(form, 'overlay', 'Choose the PDF to place on top.').read();
  return { type: 'overlay', convert: (file) => overlayPdf(file, overlay, opacity) };
});
