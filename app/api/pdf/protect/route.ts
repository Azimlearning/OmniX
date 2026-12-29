import { protect } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  // Not trimmed: spaces are allowed in passwords, and the file must open with exactly what was typed.
  const password = form.get('password');
  if (typeof password !== 'string' || !password.trim()) throw new BadRequest('Type a password.');
  return { type: 'protect', convert: (file) => protect(file, password) };
});
