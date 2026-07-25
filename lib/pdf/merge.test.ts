import { expect, test } from 'bun:test';
import { PDFDocument } from 'pdf-lib';
import { mergePdfDocuments } from './merge';

async function onePagePdf(label: string): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([200, 200]);
  page.drawText(label);
  const bytes = await pdf.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

test('mergePdfDocuments combines every input page into a valid PDF', async () => {
  const merged = await mergePdfDocuments([await onePagePdf('first'), await onePagePdf('second')]);
  const result = await PDFDocument.load(merged);
  expect(result.getPageCount()).toBe(2);
});
