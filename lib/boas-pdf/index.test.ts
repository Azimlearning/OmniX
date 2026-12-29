import { expect, test } from 'bun:test';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import { addBlankPages, addFileName, addImage, addPageNumbers, addText, adjustColours, autoRotate, autoSplit, desaturatePdf, duplicatePages, extractImages, extractPages, extractText, flattenPdf, htmlToPdf, metadata, multiPageLayout, officeToPdf, overlayPdf, parsePageRange, permissionReport, pdfToCsv, pdfToDocx, pdfToMarkdown, pdfToRtf, pdfToXlsx, redactText, removeAnnotations, removeBlankPages, removeMetadata, removePages, reorder, reversePages, rotate, sanitizePdf, scalePages, scannerEffect, setMetadata, showJavaScript, signatureReport, split, splitBySize, suggestPdfFileName, tableOfContents, textToPdf, watermark } from './index';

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
  expect((await PDFDocument.load(await autoRotate(file, 'landscape'))).getPage(0).getRotation().angle).toBe(90);
  expect((await PDFDocument.load(await reorder(file, [2, 1]))).getPageCount()).toBe(2);
  expect((await split(file, [1])).subarray(0, 2).toString()).toBe('PK');
  expect((await watermark(file, 'BOAS')).subarray(0, 4).toString()).toBe('%PDF');
  expect((await redactText(file, ['First'])).subarray(0, 4).toString()).toBe('%PDF');
  expect((await adjustColours(file, { brightness: 10, contrast: 20 })).subarray(0, 4).toString()).toBe('%PDF');
  expect((await desaturatePdf(file, 60)).subarray(0, 4).toString()).toBe('%PDF');
  expect((await scannerEffect(file, 25)).subarray(0, 4).toString()).toBe('%PDF');
  expect((await addText(file, 'Added note')).subarray(0, 4).toString()).toBe('%PDF');
  expect((await addFileName(file)).subarray(0, 4).toString()).toBe('%PDF');
  const onePixelPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mNk+M/wHwAF/gL+KjD1rwAAAABJRU5ErkJggg==', 'base64');
  expect((await addImage(file, { name: 'dot.png', mimeType: 'image/png', buffer: onePixelPng })).subarray(0, 4).toString()).toBe('%PDF');
  expect((await flattenPdf(file)).subarray(0, 4).toString()).toBe('%PDF');
  expect((await showJavaScript(file)).toString()).toContain('JavaScript report');
  expect((await signatureReport(file)).toString()).toContain('signature report');
  expect((await permissionReport(file)).toString()).toContain('permission report');
  expect((await addPageNumbers(file)).subarray(0, 4).toString()).toBe('%PDF');
});

test('Boas removes and duplicates selected pages', async () => {
  const file = await fixture();
  expect((await PDFDocument.load(await removePages(file, [1]))).getPageCount()).toBe(1);
  expect((await PDFDocument.load(await duplicatePages(file, [2]))).getPageCount()).toBe(3);
  expect((await PDFDocument.load(await extractPages(file, [2]))).getPageCount()).toBe(1);
});

test('Boas removes blank pages and splits by target size', async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const first = pdf.addPage();
  first.drawText('Keep me', { x: 40, y: 700, font });
  pdf.addPage();
  const file = { name: 'blank-test.pdf', buffer: Buffer.from(await pdf.save()), mimeType: 'application/pdf' };
  expect((await PDFDocument.load(await removeBlankPages(file))).getPageCount()).toBe(1);
  expect((await splitBySize(file, 0.01)).subarray(0, 2).toString()).toBe('PK');
  expect((await autoSplit(file)).subarray(0, 2).toString()).toBe('PK');
});

test('Boas parses ranges and reverses pages', async () => {
  const file = await fixture();
  expect(parsePageRange('1-2', 2)).toEqual([1, 2]);
  expect(() => parsePageRange('3', 2)).toThrow('outside 1-2');
  expect((await PDFDocument.load(await reversePages(file))).getPageCount()).toBe(2);
});

test('Boas reads, writes, and sanitises document metadata', async () => {
  const file = await fixture();
  const updated = await setMetadata(file, { title: 'Boas title', author: 'OmniX', keywords: ['pdf', 'boas'] });
  expect(await metadata({ ...file, buffer: updated })).toMatchObject({ title: 'Boas title', author: 'OmniX', keywords: ['pdf', 'boas'] });
  expect((await removeAnnotations(file)).subarray(0, 4).toString()).toBe('%PDF');
  const stripped = await removeMetadata({ ...file, buffer: updated });
  expect(await metadata({ ...file, buffer: stripped })).toEqual({});
  expect((await sanitizePdf({ ...file, buffer: updated })).subarray(0, 4).toString()).toBe('%PDF');
});

test('Boas scales pages while retaining the original page canvas', async () => {
  const file = await fixture();
  const scaled = await PDFDocument.load(await scalePages(file, 0.75));
  expect(scaled.getPageCount()).toBe(2);
  expect(scaled.getPage(0).getSize()).toMatchObject({ width: 595.28, height: 841.89 });
});

test('Boas inserts blank pages and overlays PDFs', async () => {
  const file = await fixture();
  expect((await PDFDocument.load(await addBlankPages(file, 2, 1))).getPageCount()).toBe(4);
  expect((await overlayPdf(file, await fixture())).subarray(0, 4).toString()).toBe('%PDF');
});

test('Boas places multiple source pages on one sheet', async () => {
  const file = await fixture();
  expect((await PDFDocument.load(await multiPageLayout(file, 2, 1))).getPageCount()).toBe(1);
});

test('Boas extracts text and produces portable export formats', async () => {
  const file = await fixture();
  expect(await extractText(file)).toContain('First page');
  expect((await pdfToMarkdown(file)).toString()).toContain('Second page');
  expect((await tableOfContents(file)).toString()).toContain('Page 1');
  expect(await suggestPdfFileName(file)).toBe('first-page.pdf');
  expect((await pdfToCsv(file)).toString()).toContain('Second page');
  expect((await pdfToRtf(file)).toString()).toContain('Second page');
  expect((await pdfToDocx(file)).subarray(0, 2).toString()).toBe('PK');
  expect((await pdfToXlsx(file)).subarray(0, 2).toString()).toBe('PK');
  expect((await textToPdf('Hello from Boas')).subarray(0, 4).toString()).toBe('%PDF');
  const unicodePdf = await textToPdf('Résumé — café naïve');
  expect(await extractText({ name: 'unicode.pdf', buffer: unicodePdf })).toContain('Résumé');
  expect((await officeToPdf({ name: 'notes.txt', buffer: Buffer.from('Office text') })).subarray(0, 4).toString()).toBe('%PDF');
  const zip = new JSZip();
  zip.file('index.html', '<h1>HTML ZIP</h1>');
  expect((await htmlToPdf({ name: 'site.zip', buffer: Buffer.from(await zip.generateAsync({ type: 'nodebuffer' })) })).subarray(0, 4).toString()).toBe('%PDF');
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AV//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AV//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2gAMAwEAAgADAAAAEP/EFBQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQMBAT8QH//EFBQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQIBAT8QH//EFBABAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8QH//Z', 'base64');
  expect((await extractImages({ name: 'image-container.pdf', buffer: Buffer.concat([Buffer.from('%PDF fake\n'), jpg]) })).subarray(0, 2).toString()).toBe('PK');
}, 15_000);
