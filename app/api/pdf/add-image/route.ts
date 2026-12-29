import { addImage } from '@/lib/boas-pdf';
import { number, oneUpload, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute(async (form) => {
  const scale = number(form, 'scale', 'Image size', { min: 1, max: 400, fallback: 25 }) / 100;
  const x = number(form, 'x', 'Distance from the left', { min: 0, max: 20_000, fallback: 36 });
  const y = number(form, 'y', 'Distance from the bottom', { min: 0, max: 20_000, fallback: 36 });
  const image = await oneUpload(form, 'image', 'Choose an image to place on the pages.').read();
  return { type: 'add-image', convert: (file) => addImage(file, image, { x, y, scale }) };
});
