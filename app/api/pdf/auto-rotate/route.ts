import { autoRotate } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const target = text(form, 'target') || 'portrait';
  if (target !== 'portrait' && target !== 'landscape') throw new BadRequest('Choose portrait or landscape.');
  return { type: 'auto-rotate', convert: (file) => autoRotate(file, target) };
});
