import { fillForm } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

function readValues(raw: string): Record<string, unknown> {
  try {
    const values: unknown = JSON.parse(raw);
    if (values && typeof values === 'object' && !Array.isArray(values)) return values as Record<string, unknown>;
  } catch {
    // Reported below with everything else that is not a set of answers.
  }
  throw new BadRequest('The answers could not be read. Load the form again.');
}

export const POST = pdfRoute((form) => {
  const values = readValues(text(form, 'values'));
  const flatten = text(form, 'flatten') === 'true';
  return { type: 'form-fill', convert: (file) => fillForm(file, values, flatten) };
});
