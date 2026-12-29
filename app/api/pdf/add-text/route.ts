import { addText } from '@/lib/boas-pdf';
import { BadRequest, number, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const words = text(form, 'text');
  if (!words) throw new BadRequest('Type the text to add.');
  const x = number(form, 'x', 'Distance from the left', { min: 0, max: 20_000, fallback: 36 });
  const y = number(form, 'y', 'Distance from the bottom', { min: 0, max: 20_000, fallback: 36 });
  const size = number(form, 'size', 'Text size', { min: 4, max: 200, fallback: 12 });
  return { type: 'add-text', convert: (file) => addText(file, words, { x, y, size }) };
});
