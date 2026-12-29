import { unlock } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const password = form.get('password');
  return { type: 'unlock', convert: (file) => unlock(file, typeof password === 'string' ? password : '') };
});
