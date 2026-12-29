import { redactText } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const terms = text(form, 'listOfText').split(',').map((term) => term.trim()).filter(Boolean);
  if (!terms.length) throw new BadRequest('Type the words to redact, separated by commas.');
  return { type: 'redact', convert: (file) => redactText(file, terms) };
});
