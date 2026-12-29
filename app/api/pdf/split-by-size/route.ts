import { baseName, splitBySize } from '@/lib/boas-pdf';
import { number, pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute((form) => {
  const megabytes = number(form, 'maxMegabytes', 'Largest size', { min: 0.01, max: 100, fallback: 5 });
  return { type: 'split-by-size', outputName: (name) => `${baseName(name)}-parts.zip`, convert: (file) => splitBySize(file, megabytes) };
});
