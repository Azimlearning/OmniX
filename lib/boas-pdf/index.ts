import { PDFCheckBox, PDFDocument, PDFDropdown, PDFOptionList, PDFTextField, degrees, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';

/** The internal, deployment-safe PDF engine. It never makes network calls. */
export interface BoasPdfFile {
  name: string;
  buffer: Buffer;
  mimeType?: string;
}

export class BoasCapabilityError extends Error {
  constructor(operation: string) {
    super(`Boas-PDF ${operation} is not implemented yet. This installation does not fall back to an external conversion service.`);
    this.name = 'BoasCapabilityError';
  }
}

async function load(file: BoasPdfFile) {
  return PDFDocument.load(file.buffer, { ignoreEncryption: true });
}

/** Rewrites a parseable document with Boas's serializer, dropping unreachable objects. */
export async function normalize(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  pdf.setProducer('Boas-PDF');
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

/** PDF/A conformance needs ICC/XMP validation; this creates a Boas-normalized archival candidate. */
export async function archive(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  pdf.setProducer('Boas-PDF');
  pdf.setCreator('OmniX Boas-PDF');
  pdf.setCreationDate(new Date());
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

function plainText(input: string) {
  return input.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\r/g, '');
}

export async function textToPdf(text: string, title = 'Boas PDF'): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const lines = plainText(text).split('\n').flatMap((line) => line.match(/.{1,92}(?:\s|$)|.{1,92}/g) ?? ['']);
  let page = pdf.addPage();
  let y = page.getHeight() - 56;
  page.drawText(title, { x: 48, y, size: 16, font: bold });
  y -= 32;
  for (const line of lines) {
    if (y < 48) { page = pdf.addPage(); y = page.getHeight() - 56; }
    page.drawText(line.trimEnd(), { x: 48, y, size: 10, font });
    y -= 14;
  }
  pdf.setProducer('Boas-PDF');
  return Buffer.from(await pdf.save());
}

export async function htmlToPdf(file: BoasPdfFile): Promise<Buffer> {
  if (/\.zip$/i.test(file.name)) throw new Error('Boas HTML-to-PDF currently accepts a single HTML file, not ZIP packages');
  return textToPdf(file.buffer.toString('utf8'), file.name.replace(/\.html?$/i, ''));
}

export async function markdownToPdf(file: BoasPdfFile): Promise<Buffer> {
  if (/\.zip$/i.test(file.name)) throw new Error('Boas Markdown-to-PDF currently accepts a single Markdown file, not ZIP packages');
  return textToPdf(file.buffer.toString('utf8').replace(/^#{1,6}\s+/gm, ''), file.name.replace(/\.md$/i, ''));
}

function xml(value: string) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

export async function extractText(file: BoasPdfFile): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({ data: new Uint8Array(file.buffer) }).promise;
  const pages: string[] = [];
  for (let index = 1; index <= document.numPages; index++) {
    const content = await (await document.getPage(index)).getTextContent();
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
  }
  return pages.join('\n\n');
}

export async function pdfToMarkdown(file: BoasPdfFile): Promise<Buffer> {
  return Buffer.from(`# ${file.name.replace(/\.pdf$/i, '')}\n\n${await extractText(file)}\n`, 'utf8');
}

export async function pdfToDocx(file: BoasPdfFile): Promise<Buffer> {
  const text = await extractText(file);
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  const paragraphs = text.split(/\n+/).filter(Boolean).map((line) => `<w:p><w:r><w:t xml:space="preserve">${xml(line)}</w:t></w:r></w:p>`).join('');
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr/></w:body></w:document>`);
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

export async function pdfToXlsx(file: BoasPdfFile): Promise<Buffer> {
  const rows = (await extractText(file)).split(/\n+/).filter(Boolean).map((line) => line.split(/\s{2,}|\t|,/));
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Extracted text" sheetId="1" r:id="rId1"/></sheets></workbook>');
  zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  const body = rows.map((cells, row) => `<row r="${row + 1}">${cells.map((cell, col) => `<c r="${String.fromCharCode(65 + col)}${row + 1}" t="inlineStr"><is><t>${xml(cell)}</t></is></c>`).join('')}</row>`).join('');
  zip.file('xl/worksheets/sheet1.xml', `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`);
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

/** Explicitly prevents a legacy provider fallback while the corresponding Boas module is built. */
export async function unavailable(operation: string): Promise<never> {
  throw new BoasCapabilityError(operation);
}

export async function rotate(file: BoasPdfFile, angle: number): Promise<Buffer> {
  const pdf = await load(file);
  for (const page of pdf.getPages()) page.setRotation(degrees((page.getRotation().angle + angle) % 360));
  return Buffer.from(await pdf.save());
}

export async function reorder(file: BoasPdfFile, order: number[]): Promise<Buffer> {
  const source = await load(file);
  const pageCount = source.getPageCount();
  if (order.length !== pageCount || new Set(order).size !== pageCount || order.some((page) => page < 1 || page > pageCount)) {
    throw new Error(`Provide every page exactly once (1-${pageCount})`);
  }
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, order.map((page) => page - 1));
  pages.forEach((page) => output.addPage(page));
  return Buffer.from(await output.save());
}

export async function watermark(file: BoasPdfFile, text: string): Promise<Buffer> {
  const pdf = await load(file);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    page.drawText(text, { x: width * 0.12, y: height * 0.45, size: Math.min(48, width / Math.max(text.length, 1)), font, color: rgb(0.45, 0.45, 0.45), opacity: 0.35, rotate: degrees(45) });
  }
  return Buffer.from(await pdf.save());
}

export async function addPageNumbers(file: BoasPdfFile, startingNumber = 1): Promise<Buffer> {
  const pdf = await load(file);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const [index, page] of pdf.getPages().entries()) {
    const { width } = page.getSize();
    const label = String(startingNumber + index);
    page.drawText(label, { x: width / 2 - font.widthOfTextAtSize(label, 10) / 2, y: 20, size: 10, font, color: rgb(0, 0, 0) });
  }
  return Buffer.from(await pdf.save());
}

export async function split(file: BoasPdfFile, splitAfterPages: number[]): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  const points = [...new Set(splitAfterPages)].sort((a, b) => a - b);
  if (points.some((page) => !Number.isInteger(page) || page < 1 || page >= total)) throw new Error(`Split pages must be between 1 and ${total - 1}`);
  const zip = new JSZip();
  const boundaries = [0, ...points, total];
  for (let part = 0; part < boundaries.length - 1; part++) {
    const output = await PDFDocument.create();
    const indices = Array.from({ length: boundaries[part + 1] - boundaries[part] }, (_, index) => boundaries[part] + index);
    const pages = await output.copyPages(source, indices);
    pages.forEach((page) => output.addPage(page));
    zip.file(`${file.name.replace(/\.pdf$/i, '')}-part-${part + 1}.pdf`, await output.save());
  }
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

export async function imagesToPdf(files: BoasPdfFile[]): Promise<Buffer> {
  if (files.length === 0) throw new Error('Provide at least one image');
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const type = file.mimeType?.toLowerCase();
    const image = type === 'image/png' ? await pdf.embedPng(file.buffer) : type === 'image/jpeg' || type === 'image/jpg' ? await pdf.embedJpg(file.buffer) : null;
    if (!image) throw new Error(`${file.name} must be a PNG or JPEG image`);
    const page = pdf.addPage([image.width, image.height]);
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  return Buffer.from(await pdf.save());
}

export async function listFormFields(file: BoasPdfFile) {
  const pdf = await load(file);
  return pdf.getForm().getFields().map((field) => ({ name: field.getName(), type: field.constructor.name }));
}

export async function fillForm(file: BoasPdfFile, values: Record<string, string>, flatten = false): Promise<Buffer> {
  const pdf = await load(file);
  const form = pdf.getForm();
  for (const field of form.getFields()) {
    const value = values[field.getName()];
    if (value === undefined) continue;
    if (field instanceof PDFTextField) field.setText(value);
    else if (field instanceof PDFCheckBox) {
      if (value === 'true' || value === '1') field.check();
      else field.uncheck();
    } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) field.select(value);
  }
  if (flatten) form.flatten();
  return Buffer.from(await pdf.save());
}
