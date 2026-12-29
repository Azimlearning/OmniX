import { rotate } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const angle = Number(text(form, 'angle'));
  if (![90, 180, 270].includes(angle)) throw new BadRequest('Choose 90, 180 or 270 degrees.');
  return { type: 'rotate', convert: (file) => rotate(file, angle) };
});
