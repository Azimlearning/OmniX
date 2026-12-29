import { metadata, removeMetadata, setMetadata } from '@/lib/boas-pdf';
import { BadRequest, formRoute, oneUpload, runPdfJob, text } from '@/lib/pdf/route-helpers';

export const POST = formRoute(async (form) => {
  const action = text(form, 'action') || 'read';
  const upload = oneUpload(form, 'file', 'Choose a PDF.');
  const result = async (data: Buffer) => ({ files: [{ name: upload.name, data }] });

  if (action === 'read') return runPdfJob('read-metadata', async () => ({ body: { metadata: await metadata(await upload.read()) } }));
  if (action === 'remove') return runPdfJob('remove-metadata', async () => result(await removeMetadata(await upload.read())));
  if (action !== 'write') throw new BadRequest('Unknown action.');
  return runPdfJob('metadata', async () => result(await setMetadata(await upload.read(), {
    title: text(form, 'title'),
    author: text(form, 'author'),
    subject: text(form, 'subject'),
    keywords: text(form, 'keywords').split(',').map((word) => word.trim()).filter(Boolean),
  })));
});
