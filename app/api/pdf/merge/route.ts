import { mergePdfs, type BoasPdfFile } from '@/lib/boas-pdf';
import { BadRequest, formRoute, runPdfJob, text, uploads } from '@/lib/pdf/route-helpers';

const MAX_FILES = 50;

export const POST = formRoute(async (form) => {
  const uploaded = uploads(form);
  if (uploaded.length < 2) throw new BadRequest('Choose at least two PDFs to merge.');
  if (uploaded.length > MAX_FILES) throw new BadRequest(`Merge up to ${MAX_FILES} PDFs at a time.`);
  const name = text(form, 'outputName').replace(/\.pdf$/i, '') || 'merged';
  const bookmarks = text(form, 'bookmarks') === 'true';
  return runPdfJob('merge', async () => {
    const files: BoasPdfFile[] = [];
    for (const upload of uploaded) files.push(await upload.read());
    return { files: [{ name: `${name}.pdf`, data: await mergePdfs(files, { bookmarks }) }] };
  });
});
