import { baseName, imagesToPdf, type BoasPdfFile } from '@/lib/boas-pdf';
import { BadRequest, formRoute, runPdfJob, uploads } from '@/lib/pdf/route-helpers';

const MAX_IMAGES = 100;

export const POST = formRoute(async (form) => {
  const images = uploads(form);
  if (!images.length) throw new BadRequest('Choose at least one image.');
  if (images.length > MAX_IMAGES) throw new BadRequest(`Choose up to ${MAX_IMAGES} images at a time.`);
  return runPdfJob('image-to-pdf', async () => {
    const files: BoasPdfFile[] = [];
    for (const image of images) files.push(await image.read());
    return { files: [{ name: `${baseName(images[0].name)}.pdf`, data: await imagesToPdf(files) }] };
  });
});
