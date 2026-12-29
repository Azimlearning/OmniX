import { expect, test } from 'bun:test';
import { PDFDocument, decodePDFRawStream, PDFRawStream } from '@cantoo/pdf-lib';
import JSZip from 'jszip';
import {
  BoasInputError, addBlankPages, addPageNumbers, addText, adjustColours, archive, autoSplit, compress, cropMargins, desaturatePdf, duplicatePages,
  extractImages, extractPages, extractText, fillForm, flattenPdf, imagesToPdf, listFormFields, markdownToPdf, mergePdfs, metadata, multiPageLayout, ocrPdf,
  overlayPdf, parsePageRange, pdfToDocx, pdfToImages, pdfToMarkdown, pdfToXlsx, permissionReport, protect, readBookmarks, redactText,
  removeBlankPages, removeImages, removeMetadata, removePages, reorder, repair, reversePages, rotate, sanitizePdf, scalePages, setMetadata,
  showJavaScript, signPdf, signatureReport, split, splitByBookmarks, splitBySize, splitRanges, suggestPdfFileName, unlock, watermark, type BoasPdfFile,
} from './index';
import { extractPageTexts } from './text';
import { pdfWith, pdfWithSecrets } from './fixtures';

const as = (buffer: Buffer, name = 'result.pdf'): BoasPdfFile => ({ name, buffer });
const pageTexts = async (buffer: Buffer) => (await extractPageTexts(as(buffer))).map((text) => text.trim());
const three = () => pdfWith(['One', 'Two', 'Three']);

/** Everything readable in the file, with compressed streams opened, as someone snooping would see. */
async function everything(buffer: Buffer): Promise<string> {
  const pdf = await PDFDocument.load(buffer, { updateMetadata: false });
  const parts = [buffer.toString('latin1')];
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    parts.push(object.toString());
    if (object instanceof PDFRawStream) {
      try {
        parts.push(Buffer.from(decodePDFRawStream(object).decode()).toString('latin1'));
      } catch {
        // Image data, which holds no text.
      }
    }
  }
  return parts.join('\n');
}

async function unzip(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  return Promise.all(Object.values(zip.files).filter((entry) => !entry.dir).map(async (entry) => ({ name: entry.name, data: await entry.async('nodebuffer') })));
}

async function pixel(buffer: Buffer, x: number, y: number): Promise<number[]> {
  const [{ data }] = await pdfToImages(as(buffer), { dpi: 72 });
  const { default: sharp } = await import('sharp');
  return [...(await sharp(data).removeAlpha().extract({ left: x, top: y, width: 1, height: 1 }).raw().toBuffer())];
}

test('page tools leave exactly the pages asked for, in order', async () => {
  const file = await three();
  expect(await pageTexts(await reorder(file, [3, 1, 2]))).toEqual(['Three', 'One', 'Two']);
  expect(await pageTexts(await reversePages(file))).toEqual(['Three', 'Two', 'One']);
  expect(await pageTexts(await removePages(file, '1-2'))).toEqual(['Three']);
  expect(await pageTexts(await extractPages(file, '3,1'))).toContain('Three');
  expect(await pageTexts(await duplicatePages(file, '2'))).toEqual(['One', 'Two', 'Two', 'Three']);
  expect(await pageTexts(await addBlankPages(file, 1, 0))).toEqual(['', 'One', 'Two', 'Three']);
  expect(await pageTexts(await removeBlankPages(await pdfWith(['One', '', 'Two'])))).toEqual(['One', 'Two']);
  expect((await PDFDocument.load(await rotate(file, 90))).getPage(0).getRotation().angle).toBe(90);
});

test('page ranges are checked against the document', () => {
  expect(parsePageRange('1,3-5', 5)).toEqual([1, 3, 4, 5]);
  for (const wrong of ['', '0', '6', '4-2', 'a', '1-', '1.5']) expect(() => parsePageRange(wrong, 5)).toThrow(BoasInputError);
});

test('split tools put every page in one file, and only one', async () => {
  const file = await three();
  const texts = async (zip: Buffer) => Promise.all((await unzip(zip)).map(async ({ data }) => pageTexts(data)));
  expect(await texts(await split(file, '1'))).toEqual([['One'], ['Two', 'Three']]);
  expect(await texts(await splitRanges(file, [{ from: 1, to: 2 }, { from: 2, to: 3 }]))).toEqual([['One', 'Two'], ['Two', 'Three']]);
  expect(await texts(await autoSplit(await pdfWith(['One', '', 'Two', 'Three'])))).toEqual([['One'], ['Two', 'Three']]);
  expect((await texts(await splitBySize(file, 0.001))).flat()).toEqual(['One', 'Two', 'Three']);
});

test('split by size stays under the limit without a rebuild for every page', async () => {
  const file = await pdfWith(Array.from({ length: 60 }, (_, index) => `Page ${index + 1}\n${'words '.repeat(20)}`));
  const parts = await unzip(await splitBySize(file, 0.02));
  expect(parts.length).toBeGreaterThan(1);
  for (const { data } of parts) expect(data.length).toBeLessThanOrEqual(0.02 * 1024 * 1024);
  expect((await Promise.all(parts.map(async ({ data }) => (await PDFDocument.load(data)).getPageCount()))).reduce((a, b) => a + b)).toBe(60);
});

test('merging adds a bookmark for each file, and splitting by them gives the files back', async () => {
  const merged = await mergePdfs([await pdfWith(['One', 'Two'], 'First.pdf'), await pdfWith(['Three'], 'Second.pdf')], { bookmarks: true });
  expect((await readBookmarks(as(merged))).map(({ title }) => title)).toEqual(['First', 'Second']);
  const parts = await unzip(await splitByBookmarks(as(merged)));
  expect(await Promise.all(parts.map(async ({ data }) => pageTexts(data)))).toEqual([['One', 'Two'], ['Three']]);
});

test('redacted words are gone from the file, not hidden under a box', async () => {
  const file = await pdfWith(['Pay Jane Smith today', 'Nothing here']);
  const redacted = await redactText(file, ['jane smith']);
  expect(await everything(redacted)).not.toContain('Jane');
  expect((await pageTexts(redacted))[1]).toBe('Nothing here');
  expect(redactText(file, ['absent'])).rejects.toThrow('none of those words were found');
});

test('sanitize and metadata removal take the secrets out of the file itself', async () => {
  const file = await pdfWithSecrets();
  expect(await everything(file.buffer)).toContain('SecretNote');
  const clean = await everything(await sanitizePdf(file));
  for (const secret of ['SecretAuthor', 'SecretNote', 'SecretScript']) expect(clean).not.toContain(secret);
  expect(await everything(await removeMetadata(file))).not.toContain('SecretAuthor');
  expect((await showJavaScript(file)).toString()).toContain('SecretScript');
  expect(await everything(await archive(file))).not.toContain('SecretScript');
});

test('metadata is written, read back and used for file names', async () => {
  const file = as(await setMetadata(await three(), { title: 'Quarterly: report/1', author: 'Zoë', keywords: ['tea, green', 'cups'] }));
  expect(await metadata(file)).toMatchObject({ title: 'Quarterly: report/1', author: 'Zoë' });
  expect(await suggestPdfFileName(file)).toMatch(/^[^/\\:]+\.pdf$/);
});

test('a password locks the file, and only the right one opens it', async () => {
  const locked = as(await protect(await three(), 'pass word'));
  expect(locked.buffer.toString('latin1')).toContain('/Encrypt');
  expect(extractText(locked)).rejects.toThrow('Unlock PDF');
  expect(rotate(locked, 90)).rejects.toThrow('Unlock PDF');
  expect(unlock(locked, 'wrong')).rejects.toThrow(BoasInputError);
  expect(await pageTexts(await unlock(locked, 'pass word'))).toEqual(['One', 'Two', 'Three']);
  expect((await permissionReport(locked)).toString()).toMatch(/password|locked/i);
});

test('a signature is valid until one byte changes', async () => {
  const { default: forge } = await import('node-forge');
  const keys = forge.pki.rsa.generateKeyPair(1024);
  const certificate = forge.pki.createCertificate();
  certificate.publicKey = keys.publicKey;
  certificate.serialNumber = '01';
  certificate.validity.notBefore = new Date(2020, 0, 1);
  certificate.validity.notAfter = new Date(2099, 0, 1);
  const who = [{ name: 'commonName', value: 'Test Signer' }];
  certificate.setSubject(who);
  certificate.setIssuer(who);
  certificate.sign(keys.privateKey, forge.md.sha256.create());
  const signed = await signPdf(await three(), {
    type: 'pem', key: Buffer.from(forge.pki.privateKeyToPem(keys.privateKey)), certificate: Buffer.from(forge.pki.certificateToPem(certificate)),
  });
  const report = (await signatureReport(as(signed))).toString();
  expect(report).toContain('Test Signer');
  expect(report).toContain('Result: valid. Nothing has changed');
  const tampered = Buffer.from(signed);
  tampered[signed.indexOf('MediaBox') + 12] ^= 1;
  expect((await signatureReport(as(tampered))).toString()).toContain('NOT VALID');
});

test('form answers are saved, read back and can be locked in', async () => {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([400, 600]);
  const form = pdf.getForm();
  form.createTextField('name').addToPage(page, { x: 40, y: 500, width: 200, height: 24 });
  form.createCheckBox('agree').addToPage(page, { x: 40, y: 460, width: 16, height: 16 });
  const file = as(Buffer.from(await pdf.save()));
  const answers = { name: 'Łukasz Żółć', agree: 'true' };
  const filled = await listFormFields(as(await fillForm(file, answers)));
  expect(Object.fromEntries(filled.map((field) => [field.name, field.value]))).toEqual(answers);
  const flat = as(await fillForm(file, answers, true));
  expect(await listFormFields(flat)).toEqual([]);
  expect(await extractText(flat)).toContain('Łukasz Żółć');
  expect(await listFormFields(as(await flattenPdf(file)))).toEqual([]);
});

test('stamps land on the page, right way up on turned pages, in any alphabet', async () => {
  const file = as(await rotate(await pdfWith(['Body']), 90));
  expect(await extractText(as(await watermark(file, 'ZAŻÓŁĆ')))).toContain('ZAŻÓŁĆ');
  expect(await extractText(as(await addText(file, 'Margin note')))).toContain('Margin note');
  expect(await extractText(as(await addPageNumbers(await three(), 7)))).toMatch(/One[\s\S]*7[\s\S]*Two[\s\S]*8/);
  expect(addText(file, '你好')).rejects.toThrow(BoasInputError);
});

test('colour tools change ink and leave white paper white', async () => {
  const { default: sharp } = await import('sharp');
  const red = await sharp({ create: { width: 200, height: 300, channels: 3, background: '#d02020' } }).png().toBuffer();
  const pdf = await PDFDocument.create();
  pdf.addPage([400, 600]).drawImage(await pdf.embedPng(red), { x: 0, y: 0, width: 200, height: 300 });
  const file = as(Buffer.from(await pdf.save()));
  const grey = await desaturatePdf(file, 100);
  const [r, g, b] = await pixel(grey, 50, 450);
  expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(6);
  for (const result of [grey, await adjustColours(file, { contrast: 40 })]) {
    for (const channel of await pixel(result, 350, 50)) expect(channel).toBeGreaterThan(252);
  }
});

test('image tools take pictures in and out', async () => {
  const { default: sharp } = await import('sharp');
  const noise = { create: { width: 1600, height: 1200, channels: 3 as const, background: '#808080', noise: { type: 'gaussian' as const, mean: 128, sigma: 30 } } };
  const photo = await sharp(noise).jpeg({ quality: 95 }).toBuffer();
  const file = as(await imagesToPdf([{ name: 'photo.jpg', buffer: photo }, { name: 'logo.webp', buffer: await sharp(noise).resize(100).webp().toBuffer() }]));
  expect((await PDFDocument.load(file.buffer)).getPageCount()).toBe(2);
  expect(await extractImages(file)).toHaveLength(2);
  expect((await compress(file, 9)).length).toBeLessThan(file.buffer.length / 2);
  expect((await removeImages(file)).length).toBeLessThan(5000);
  expect(imagesToPdf([{ name: 'fake.png', buffer: Buffer.from('not an image') }])).rejects.toThrow('fake.png');
  const pages = await pdfToImages(await three(), { format: 'webp', dpi: 72 });
  expect(pages.map(({ name }) => name)).toEqual(['report-page-1.webp', 'report-page-2.webp', 'report-page-3.webp']);
  expect(await sharp(pages[0].data).metadata()).toMatchObject({ format: 'webp', width: 400, height: 600 });
});

test('compressing never makes a file bigger', async () => {
  const file = await three();
  expect((await compress(file, 5)).length).toBeLessThanOrEqual(file.buffer.length);
});

test('layout tools keep the words and change the sheets', async () => {
  const file = await three();
  expect(await pageTexts(await multiPageLayout(file, 2, 2))).toHaveLength(1);
  expect(await extractText(as(await multiPageLayout(file, 2, 2)))).toContain('Three');
  expect((await PDFDocument.load(await scalePages(file, 0.5))).getPage(0).getSize()).toEqual({ width: 400, height: 600 });
  const { width, height } = (await PDFDocument.load(await cropMargins(file))).getPage(0).getCropBox();
  expect(width * height).toBeLessThan(400 * 600 / 4);
  expect(await extractText(as(await overlayPdf(file, await pdfWith(['Letterhead']), 0.5)))).toMatch(/One[\s\S]*Letterhead|Letterhead[\s\S]*One/);
});

test('conversions carry the words across', async () => {
  const made = as(await markdownToPdf({ name: 'notes.md', buffer: Buffer.from('# Tea list\n\nGreen tea is **good**.\n\n- Sencha\n- Matcha\n') }));
  const markdown = (await pdfToMarkdown(made)).toString();
  expect(markdown).toMatch(/^#+ Tea list/m);
  expect(markdown).toMatch(/^- Sencha/m);
  const word = await JSZip.loadAsync(await pdfToDocx(made));
  expect(await word.file('word/document.xml')!.async('string')).toContain('Green tea is good.');
  const sheets = await unzip(await pdfToXlsx(await three(), () => [2]));
  const text = sheets.map(({ data }) => data.toString()).join('');
  expect(text).toContain('Two');
  expect(text).not.toContain('Three');
});

test('OCR makes a picture of text searchable, and a scan says what to do', async () => {
  const [{ data }] = await pdfToImages(await pdfWith(['Invoice total due']), { dpi: 200 });
  const scan = as(await imagesToPdf([{ name: 'scan.png', buffer: data }]), 'scan.pdf');
  expect(pdfToDocx(scan)).rejects.toThrow('OCR');
  expect(await extractText(as(await ocrPdf(scan)))).toMatch(/Invoice total due/);
}, 20_000);

test('damaged files are repaired, and hopeless ones refused politely', async () => {
  const { buffer } = await three();
  const broken = as(buffer.subarray(0, buffer.lastIndexOf('startxref')));
  expect(await pageTexts(await repair(broken))).toEqual(['One', 'Two', 'Three']);
  expect(rotate(as(Buffer.from('hello')), 90)).rejects.toThrow(BoasInputError);
});
