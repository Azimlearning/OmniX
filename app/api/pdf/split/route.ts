import { baseName, split, splitRanges } from '@/lib/boas-pdf';
import { BadRequest, pdfRoute, text } from '@/lib/pdf/route-helpers';

function readRanges(raw: string): Array<{ from: number; to: number }> {
  try {
    const ranges: unknown = JSON.parse(raw);
    if (Array.isArray(ranges) && ranges.length && ranges.every((range) => Number.isInteger(range?.from) && Number.isInteger(range?.to))) return ranges;
  } catch {
    // Reported below.
  }
  throw new BadRequest('Give each range a first and last page.');
}

export const POST = pdfRoute((form) => {
  const outputName = (name: string) => `${baseName(name)}-split.zip`;
  const rawRanges = text(form, 'ranges');
  if (rawRanges) {
    const ranges = readRanges(rawRanges);
    return { type: 'split', outputName, convert: (file) => splitRanges(file, ranges) };
  }
  const after = text(form, 'pageNumbers');
  if (!after) throw new BadRequest('Choose where to split the PDF.');
  return { type: 'split', outputName, convert: (file) => split(file, after) };
});
