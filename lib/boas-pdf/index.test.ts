import { expect, test } from 'bun:test';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { addPageNumbers, extractText, pdfToDocx, pdfToMarkdown, pdfToXlsx, reorder, rotate, split, textToPdf, watermark } from './index';

async function fixture() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const text of ['First page', 'Second page']) {
    const page = pdf.addPage();
    page.drawText(text, { x: 40, y: 700, font });
  }
  return { name: 'fixture.pdf', buffer: Buffer.from(await pdf.save()), mimeType: 'application/pdf' };
}

test('Boas rotates, reorders, splits, and stamps PDFs without a service', async () => {
  const file = await fixture();
  expect((await PDFDocument.load(await rotate(file, 90))).getPage(0).getRotation().angle).toBe(90);
  expect((await PDFDocument.load(await reorder(file, [2, 1]))).getPageCount()).toBe(2);
  expect((await split(file, [1])).subarray(0, 2).toString()).toBe('PK');
  expect((await watermark(file, 'BOAS')).subarray(0, 4).toString()).toBe('%PDF');
  expect((await addPageNumbers(file)).subarray(0, 4).toString()).toBe('%PDF');
});

test('Boas extracts text and produces portable export formats', async () => {
  const file = await fixture();
  expect(await extractText(file)).toContain('First page');
  expect((await pdfToMarkdown(file)).toString()).toContain('Second page');
  expect((await pdfToDocx(file)).subarray(0, 2).toString()).toBe('PK');
  expect((await pdfToXlsx(file)).subarray(0, 2).toString()).toBe('PK');
  expect((await textToPdf('Hello from Boas')).subarray(0, 4).toString()).toBe('%PDF');
}, 15_000);
