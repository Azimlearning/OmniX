import { listFormFields } from '@/lib/boas-pdf';
import { formRoute, oneUpload, runPdfJob } from '@/lib/pdf/route-helpers';

export const POST = formRoute(async (form) => {
  const upload = oneUpload(form, 'file', 'Choose a PDF form.');
  return runPdfJob('form-fields', async () => ({ body: { fields: await listFormFields(await upload.read()) } }));
});
