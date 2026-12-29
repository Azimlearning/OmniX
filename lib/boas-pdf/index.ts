import { BlendMode, PDFCheckBox, PDFDocument, PDFDropdown, PDFName, PDFOptionList, PDFTextField, degrees, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import { createRequire } from 'module';
import { dirname, join } from 'path';

const requireForBoas = createRequire(import.meta.url);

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
  return PDFDocument.load(file.buffer, { ignoreEncryption: true, updateMetadata: false });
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
  if (/\.zip$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file.buffer);
    const htmlFile = zip.file(/(^|\/)index\.html?$/i)[0] ?? zip.file(/\.html?$/i)[0];
    if (!htmlFile) throw new Error('HTML ZIP must include an .html file');
    return textToPdf(await htmlFile.async('string'), htmlFile.name.replace(/.*\//, '').replace(/\.html?$/i, ''));
  }
  return textToPdf(file.buffer.toString('utf8'), file.name.replace(/\.html?$/i, ''));
}

export async function markdownToPdf(file: BoasPdfFile): Promise<Buffer> {
  if (/\.zip$/i.test(file.name)) throw new Error('Boas Markdown-to-PDF currently accepts a single Markdown file, not ZIP packages');
  return textToPdf(file.buffer.toString('utf8').replace(/^#{1,6}\s+/gm, ''), file.name.replace(/\.md$/i, ''));
}

function xmlText(value: string) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractOfficeText(file: BoasPdfFile) {
  if (/\.txt$/i.test(file.name)) return file.buffer.toString('utf8');
  if (/\.rtf$/i.test(file.name)) return file.buffer.toString('utf8').replace(/\\'[0-9a-fA-F]{2}/g, '').replace(/\\[a-z]+\d* ?|[{}]/g, ' ');
  if (!/\.(docx|xlsx|pptx)$/i.test(file.name)) throw new Error('Boas Office-to-PDF currently supports .docx, .xlsx, .pptx, .txt, and .rtf files');

  const zip = await JSZip.loadAsync(file.buffer);
  const xmlFiles = Object.values(zip.files).filter((entry) => !entry.dir && /\.(xml)$/i.test(entry.name));
  const selected = xmlFiles.filter((entry) =>
    /^(word\/document|xl\/sharedStrings|xl\/worksheets\/sheet|ppt\/slides\/slide)\d*\.xml$/i.test(entry.name)
  );
  const chunks: string[] = [];
  for (const entry of selected.length ? selected : xmlFiles) {
    const xmlContent = await entry.async('string');
    const textMatches = [...xmlContent.matchAll(/<(?:\w+:)?t[^>]*>([\s\S]*?)<\/(?:\w+:)?t>|<(?:\w+:)?v[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/g)];
    const text = textMatches.map((match) => xmlText(match[1] ?? match[2] ?? '')).filter(Boolean).join('\n');
    if (text) chunks.push(text);
  }
  return chunks.join('\n\n') || 'No readable Office text found.';
}

export async function officeToPdf(file: BoasPdfFile): Promise<Buffer> {
  return textToPdf(await extractOfficeText(file), file.name.replace(/\.[^.]+$/i, ''));
}

function xml(value: string) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function decodePdfLiteral(input: string) {
  return input
    .replace(/^[(]|[)]$/g, '')
    .replace(/\\([nrtbf])/g, (_, value: string) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[value] ?? value))
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\([0-7]{1,3})/g, (_, value: string) => String.fromCharCode(Number.parseInt(value, 8)));
}

function decodePdfHex(input: string) {
  const hex = input.replace(/[<>\s]/g, '');
  const chars: string[] = [];
  for (let index = 0; index < hex.length - 1; index += 2) chars.push(String.fromCharCode(Number.parseInt(hex.slice(index, index + 2), 16)));
  return chars.join('');
}

export async function showJavaScript(file: BoasPdfFile): Promise<Buffer> {
  const raw = file.buffer.toString('latin1');
  const snippets: string[] = [];
  for (const match of raw.matchAll(/\/JS\s*(\((?:\\.|[^\\()])*\)|<[\dA-Fa-f\s]+>|\d+\s+\d+\s+R)?/g)) {
    const value = match[1]?.trim();
    if (!value) {
      snippets.push('JavaScript action marker found, but the script body is indirect or compressed.');
    } else if (value.startsWith('(')) {
      snippets.push(decodePdfLiteral(value));
    } else if (value.startsWith('<')) {
      snippets.push(decodePdfHex(value));
    } else {
      snippets.push(`JavaScript action references object ${value}.`);
    }
  }

  const hasNameTree = /\/JavaScript\b/.test(raw);
  const report = [
    `Boas-PDF JavaScript report for ${file.name}`,
    '',
    hasNameTree ? 'JavaScript name tree/action markers were found.' : 'No /JavaScript name tree marker found.',
    snippets.length ? '' : 'No inline /JS script bodies found.',
    ...snippets.map((snippet, index) => `--- Script ${index + 1} ---\n${snippet}`),
    '',
  ].join('\n');
  return Buffer.from(report, 'utf8');
}

export async function signatureReport(file: BoasPdfFile): Promise<Buffer> {
  const raw = file.buffer.toString('latin1');
  const byteRanges = [...raw.matchAll(/\/ByteRange\s*\[([^\]]+)\]/g)].map((match) => match[1].trim().replace(/\s+/g, ' '));
  const subFilters = [...raw.matchAll(/\/SubFilter\s*\/([A-Za-z0-9_.-]+)/g)].map((match) => match[1]);
  const signatureNames = [...raw.matchAll(/\/FT\s*\/Sig[\s\S]{0,500}?\/T\s*\((.*?)\)/g)].map((match) => decodePdfLiteral(`(${match[1]})`));
  const hasSignatureDictionary = /\/Type\s*\/Sig\b|\/FT\s*\/Sig\b/.test(raw);
  const lines = [
    `Boas-PDF signature report for ${file.name}`,
    '',
    hasSignatureDictionary || byteRanges.length ? 'Signature markers were found.' : 'No PDF signature markers were found.',
    `Signature fields: ${signatureNames.length ? signatureNames.join(', ') : 'none detected'}`,
    `ByteRange entries: ${byteRanges.length || 0}`,
    ...byteRanges.map((range, index) => `ByteRange ${index + 1}: ${range}`),
    `SubFilter entries: ${subFilters.length ? subFilters.join(', ') : 'none detected'}`,
    '',
    'Note: this report inspects embedded signature structures. It does not perform certificate-chain or digest validation.',
    '',
  ];
  return Buffer.from(lines.join('\n'), 'utf8');
}

export async function permissionReport(file: BoasPdfFile): Promise<Buffer> {
  const raw = file.buffer.toString('latin1');
  const encrypted = /\/Encrypt\b/.test(raw);
  const filters = [...raw.matchAll(/\/Filter\s*\/([A-Za-z0-9_.-]+)/g)].map((match) => match[1]);
  const subFilters = [...raw.matchAll(/\/SubFilter\s*\/([A-Za-z0-9_.-]+)/g)].map((match) => match[1]);
  const permissionFlags = [...raw.matchAll(/\/P\s+(-?\d+)/g)].map((match) => Number(match[1]));
  const revisions = [...raw.matchAll(/\/R\s+(\d+)/g)].map((match) => Number(match[1]));
  const lines = [
    `Boas-PDF permission report for ${file.name}`,
    '',
    encrypted ? 'Encryption dictionary marker: found' : 'Encryption dictionary marker: not found',
    `Security filters: ${filters.length ? [...new Set(filters)].join(', ') : 'none detected'}`,
    `Security subfilters: ${subFilters.length ? [...new Set(subFilters)].join(', ') : 'none detected'}`,
    `Permission flags: ${permissionFlags.length ? permissionFlags.join(', ') : 'none detected'}`,
    `Security revisions: ${revisions.length ? [...new Set(revisions)].join(', ') : 'none detected'}`,
    '',
    'Note: this report inspects PDF security markers. It does not decrypt files or rewrite permissions.',
    '',
  ];
  return Buffer.from(lines.join('\n'), 'utf8');
}

async function loadPdfJsDocument(file: BoasPdfFile) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfjsBuildPath = requireForBoas.resolve('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfjsRoot = dirname(dirname(dirname(pdfjsBuildPath)));
  pdfjs.GlobalWorkerOptions.workerSrc = requireForBoas.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
  return pdfjs.getDocument({
    data: new Uint8Array(file.buffer),
    // CID/encoded-font PDFs need the bundled CMaps to resolve glyph ids to real Unicode text.
    // Disable worker fetches so PDF.js uses its Node filesystem factories in Vercel functions.
    cMapUrl: `${join(pdfjsRoot, 'cmaps').replaceAll('\\', '/')}/`,
    cMapPacked: true,
    standardFontDataUrl: `${join(pdfjsRoot, 'standard_fonts').replaceAll('\\', '/')}/`,
    useWorkerFetch: false,
  }).promise;
}

export async function extractText(file: BoasPdfFile): Promise<string> {
  return (await extractPageTexts(file)).join('\n\n');
}

async function extractPageTexts(file: BoasPdfFile): Promise<string[]> {
  try {
    const document = await loadPdfJsDocument(file);
    const pages: string[] = [];
    for (let index = 1; index <= document.numPages; index++) {
      const content = await (await document.getPage(index)).getTextContent();
      pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
    }
    return pages;
  } catch {
    // Next's server bundler cannot always package PDF.js's fake-worker module. Extract literal text
    // operands as a dependency-free fallback; scanned/encrypted PDFs intentionally yield no text.
    return [[...file.buffer.toString('latin1').matchAll(/\((?:\\.|[^\\()])*\)\s*(?:Tj|'|\")/g)]
      .map(([match]) => match.slice(1, match.lastIndexOf(')')).replace(/\\([()\\])/g, '$1').replace(/\\n/g, '\n'))
      .join('\n')];
  }
}

export async function redactText(file: BoasPdfFile, terms: string[]): Promise<Buffer> {
  const needles = terms.map((term) => term.trim().toLowerCase()).filter(Boolean);
  if (!needles.length) throw new Error('Provide at least one redaction term');

  const source = await load(file);
  const document = await loadPdfJsDocument(file);
  const pages = source.getPages();

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const pdfJsPage = await document.getPage(pageNumber);
    const content = await pdfJsPage.getTextContent();
    const page = pages[pageNumber - 1];
    if (!page) continue;

    for (const item of content.items) {
      const value = 'str' in item ? item.str : '';
      if (!value || !needles.some((term) => value.toLowerCase().includes(term))) continue;

      const transform = 'transform' in item ? item.transform : [1, 0, 0, 1, 0, 0];
      const x = Number(transform[4] ?? 0);
      const y = Number(transform[5] ?? 0);
      const width = Math.max(Number('width' in item ? item.width : 0), value.length * 5);
      const height = Math.max(Math.abs(Number(transform[3] ?? 0)), Number('height' in item ? item.height : 0), 10);
      page.drawRectangle({
        x: Math.max(0, x - 1),
        y: Math.max(0, y - 2),
        width: width + 2,
        height: height + 4,
        color: rgb(0, 0, 0),
        opacity: 1,
      });
    }
  }

  return sanitizePdf({ ...file, buffer: Buffer.from(await source.save()) });
}

export async function pdfToMarkdown(file: BoasPdfFile): Promise<Buffer> {
  return Buffer.from(`# ${file.name.replace(/\.pdf$/i, '')}\n\n${await extractText(file)}\n`, 'utf8');
}

export async function tableOfContents(file: BoasPdfFile): Promise<Buffer> {
  const pageTexts = await extractPageTexts(file);
  const lines = pageTexts.map((text, index) => {
    const title = text.split(/\n|\s{3,}/).map((part) => part.trim()).find(Boolean) ?? 'Untitled page';
    return `${index + 1}. Page ${index + 1} - ${title.slice(0, 120)}`;
  });
  return Buffer.from(`# Table of Contents\n\n${lines.join('\n')}\n`, 'utf8');
}

function filenameSlug(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80);
}

export async function suggestPdfFileName(file: BoasPdfFile): Promise<string> {
  const metadataTitle = (await metadata(file)).title;
  const text = metadataTitle || (await extractText(file)).split(/\n|\s{3,}/).map((part) => part.trim()).find(Boolean);
  const slug = filenameSlug(text || file.name.replace(/\.pdf$/i, ''));
  return `${slug || 'document'}.pdf`;
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export async function pdfToCsv(file: BoasPdfFile): Promise<Buffer> {
  const rows = (await extractText(file))
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/\s{2,}|\t|,/).map((cell) => csvCell(cell.trim())).join(','));
  return Buffer.from(`${rows.join('\n')}\n`, 'utf8');
}

function rtfText(value: string) {
  return value.replace(/[\\{}]/g, '\\$&').replace(/\r?\n/g, '\\par\n');
}

export async function pdfToRtf(file: BoasPdfFile): Promise<Buffer> {
  const title = file.name.replace(/\.pdf$/i, '');
  const text = await extractText(file);
  return Buffer.from(`{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Helvetica;}}\\f0\\fs24\\b ${rtfText(title)}\\b0\\par\n${rtfText(text)}\\par\n}`, 'utf8');
}

export async function extractImages(file: BoasPdfFile): Promise<Buffer> {
  const zip = new JSZip();
  const bytes = file.buffer;
  let cursor = 0;
  let count = 0;
  while (cursor < bytes.length - 1) {
    const start = bytes.indexOf(Buffer.from([0xff, 0xd8]), cursor);
    if (start === -1) break;
    const end = bytes.indexOf(Buffer.from([0xff, 0xd9]), start + 2);
    if (end === -1) break;
    count++;
    zip.file(`image-${String(count).padStart(3, '0')}.jpg`, bytes.subarray(start, end + 2));
    cursor = end + 2;
  }
  if (!count) throw new Error('No embedded JPEG images were found. Boas image raster extraction is still being expanded.');
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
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

export async function pdfToPptx(file: BoasPdfFile): Promise<Buffer> {
  const text = await extractText(file);
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>');
  zip.file('ppt/presentation.xml', '<?xml version="1.0"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
  zip.file('ppt/_rels/presentation.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>');
  const paragraphs = text.split(/\n+/).filter(Boolean).slice(0, 30).map((line) => `<a:p><a:r><a:rPr lang="en-US" sz="1800"/><a:t>${xml(line)}</a:t></a:r></a:p>`).join('');
  zip.file('ppt/slides/slide1.xml', `<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Boas PDF text"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="11277600" cy="5943600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${paragraphs || '<a:p/>'}</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`);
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

export async function autoRotate(file: BoasPdfFile, target: 'portrait' | 'landscape' = 'portrait'): Promise<Buffer> {
  const pdf = await load(file);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const isLandscape = width > height;
    if ((target === 'portrait' && isLandscape) || (target === 'landscape' && !isLandscape)) {
      page.setRotation(degrees((page.getRotation().angle + 90) % 360));
    }
  }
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

export function parsePageRange(input: string, totalPages: number): number[] {
  const pages = new Set<number>();
  for (const part of input.split(',').map((value) => value.trim()).filter(Boolean)) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!match) throw new Error(`Invalid page range: ${part}`);
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > totalPages) throw new Error(`Page range ${part} is outside 1-${totalPages}`);
    for (let page = start; page <= end; page++) pages.add(page);
  }
  if (!pages.size) throw new Error('Provide at least one page');
  return [...pages].sort((a, b) => a - b);
}

export async function reversePages(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, source.getPageIndices().reverse());
  pages.forEach((page) => output.addPage(page));
  return Buffer.from(await output.save());
}

export async function removePages(file: BoasPdfFile, pagesToRemove: number[]): Promise<Buffer> {
  const source = await load(file);
  const remove = new Set(pagesToRemove);
  const keep = source.getPageIndices().filter((index) => !remove.has(index + 1));
  if (keep.length === source.getPageCount()) throw new Error('Select at least one valid page to remove');
  if (keep.length === 0) throw new Error('A PDF must retain at least one page');
  const output = await PDFDocument.create();
  (await output.copyPages(source, keep)).forEach((page) => output.addPage(page));
  return Buffer.from(await output.save());
}

export async function extractPages(file: BoasPdfFile, pagesToExtract: number[]): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (!pagesToExtract.length || pagesToExtract.some((page) => !Number.isInteger(page) || page < 1 || page > total)) {
    throw new Error(`Pages must be between 1 and ${total}`);
  }
  const output = await PDFDocument.create();
  (await output.copyPages(source, pagesToExtract.map((page) => page - 1))).forEach((page) => output.addPage(page));
  return Buffer.from(await output.save());
}

export async function duplicatePages(file: BoasPdfFile, pagesToDuplicate: number[]): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (pagesToDuplicate.some((page) => !Number.isInteger(page) || page < 1 || page > total)) throw new Error(`Pages must be between 1 and ${total}`);
  const output = await PDFDocument.create();
  const order = source.getPageIndices();
  for (const index of order) {
    const [page] = await output.copyPages(source, [index]);
    output.addPage(page);
    if (pagesToDuplicate.includes(index + 1)) {
      const [copy] = await output.copyPages(source, [index]);
      output.addPage(copy);
    }
  }
  return Buffer.from(await output.save());
}

export interface BoasMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  creator?: string;
}

export async function metadata(file: BoasPdfFile): Promise<BoasMetadata> {
  const pdf = await load(file);
  const rawKeywords = pdf.getKeywords();
  const values: BoasMetadata = {
    title: pdf.getTitle(),
    author: pdf.getAuthor(),
    subject: pdf.getSubject(),
    keywords: rawKeywords ? rawKeywords.split(/\s+/).filter(Boolean) : undefined,
    creator: pdf.getCreator(),
  };
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as BoasMetadata;
}

export async function setMetadata(file: BoasPdfFile, values: BoasMetadata): Promise<Buffer> {
  const pdf = await load(file);
  if (values.title !== undefined) pdf.setTitle(values.title);
  if (values.author !== undefined) pdf.setAuthor(values.author);
  if (values.subject !== undefined) pdf.setSubject(values.subject);
  if (values.keywords !== undefined) pdf.setKeywords(values.keywords);
  if (values.creator !== undefined) pdf.setCreator(values.creator);
  pdf.setProducer('Boas-PDF');
  return Buffer.from(await pdf.save());
}

/** Remove the document-information dictionary, rather than merely blanking its visible fields. */
export async function removeMetadata(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  delete pdf.context.trailerInfo.Info;
  return Buffer.from(await pdf.save());
}

export async function removeAnnotations(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  for (const page of pdf.getPages()) page.node.delete(PDFName.of('Annots'));
  return Buffer.from(await pdf.save());
}

export async function sanitizePdf(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  delete pdf.context.trailerInfo.Info;
  pdf.catalog.delete(PDFName.of('Names'));
  pdf.catalog.delete(PDFName.of('OpenAction'));
  pdf.catalog.delete(PDFName.of('AA'));
  for (const page of pdf.getPages()) {
    page.node.delete(PDFName.of('Annots'));
    page.node.delete(PDFName.of('AA'));
  }
  pdf.setProducer('Boas-PDF');
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

export async function removeBlankPages(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const pageTexts = await extractPageTexts(file);
  const keep = source.getPageIndices().filter((index) => (pageTexts[index] ?? '').trim().length > 0);
  if (keep.length === 0) throw new Error('Boas could not find a non-blank page to keep');
  if (keep.length === source.getPageCount()) return normalize(file);
  const output = await PDFDocument.create();
  (await output.copyPages(source, keep)).forEach((page) => output.addPage(page));
  output.setProducer('Boas-PDF');
  return Buffer.from(await output.save());
}

export async function scalePages(file: BoasPdfFile, scale: number): Promise<Buffer> {
  if (!Number.isFinite(scale) || scale <= 0 || scale > 4) throw new Error('Scale must be greater than 0 and no more than 4');
  const source = await load(file);
  const output = await PDFDocument.create();
  for (const index of source.getPageIndices()) {
    const sourcePage = source.getPage(index);
    const { width, height } = sourcePage.getSize();
    const embedded = await output.embedPage(sourcePage);
    const page = output.addPage([width, height]);
    const scaledWidth = width * scale;
    const scaledHeight = height * scale;
    page.drawPage(embedded, { x: (width - scaledWidth) / 2, y: (height - scaledHeight) / 2, width: scaledWidth, height: scaledHeight });
  }
  return Buffer.from(await output.save());
}

export async function adjustColours(file: BoasPdfFile, options: { brightness?: number; contrast?: number } = {}): Promise<Buffer> {
  const brightness = options.brightness ?? 0;
  const contrast = options.contrast ?? 0;
  if (![brightness, contrast].every(Number.isFinite) || brightness < -100 || brightness > 100 || contrast < 0 || contrast > 100) {
    throw new Error('Brightness must be -100 to 100 and contrast must be 0 to 100');
  }
  const pdf = await load(file);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    if (brightness > 0) {
      page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1), opacity: brightness / 150, blendMode: BlendMode.Screen });
    } else if (brightness < 0) {
      page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0, 0, 0), opacity: Math.abs(brightness) / 150, blendMode: BlendMode.Multiply });
    }
    if (contrast > 0) {
      page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.5, 0.5, 0.5), opacity: contrast / 150, blendMode: BlendMode.Overlay });
    }
  }
  return Buffer.from(await pdf.save());
}

export async function desaturatePdf(file: BoasPdfFile, strength = 60): Promise<Buffer> {
  if (!Number.isFinite(strength) || strength < 0 || strength > 100) throw new Error('Desaturation strength must be between 0 and 100');
  const pdf = await load(file);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.5, 0.5, 0.5), opacity: strength / 220, blendMode: BlendMode.SoftLight });
    page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1), opacity: strength / 500, blendMode: BlendMode.Screen });
  }
  return Buffer.from(await pdf.save());
}

export async function scannerEffect(file: BoasPdfFile, intensity = 30): Promise<Buffer> {
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 100) throw new Error('Scanner effect intensity must be between 0 and 100');
  const pdf = await load(file);
  const opacity = intensity / 500;
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.96, 0.96, 0.92), opacity: intensity / 700, blendMode: BlendMode.Multiply });
    for (let y = 18; y < height; y += 24) {
      page.drawLine({ start: { x: 0, y }, end: { x: width, y: y + 0.4 }, thickness: 0.35, color: rgb(0.1, 0.1, 0.1), opacity });
    }
  }
  return Buffer.from(await pdf.save());
}

export async function addBlankPages(file: BoasPdfFile, count: number, afterPage?: number): Promise<Buffer> {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('Blank page count must be between 1 and 100');
  const source = await load(file);
  const insertion = afterPage ?? source.getPageCount();
  if (!Number.isInteger(insertion) || insertion < 0 || insertion > source.getPageCount()) throw new Error('Insertion page is out of range');
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, source.getPageIndices());
  const template = source.getPage(Math.max(0, Math.min(insertion, source.getPageCount() - 1)));
  const { width, height } = template.getSize();
  for (const [index, page] of pages.entries()) {
    output.addPage(page);
    if (index + 1 === insertion) for (let blank = 0; blank < count; blank++) output.addPage([width, height]);
  }
  if (insertion === 0) for (let blank = 0; blank < count; blank++) output.insertPage(blank, [width, height]);
  return Buffer.from(await output.save());
}

export async function overlayPdf(file: BoasPdfFile, overlay: BoasPdfFile, opacity = 1): Promise<Buffer> {
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw new Error('Overlay opacity must be between 0 and 1');
  const pdf = await load(file);
  const overlayPdf = await load(overlay);
  const overlayPages = overlayPdf.getPages();
  if (!overlayPages.length) throw new Error('Overlay PDF has no pages');
  for (const [index, page] of pdf.getPages().entries()) {
    const source = overlayPages[Math.min(index, overlayPages.length - 1)];
    const embedded = await pdf.embedPage(source);
    const { width, height } = page.getSize();
    page.drawPage(embedded, { x: 0, y: 0, width, height, opacity });
  }
  return Buffer.from(await pdf.save());
}

export async function multiPageLayout(file: BoasPdfFile, columns = 2, rows = 2, margin = 18): Promise<Buffer> {
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns * rows > 16) {
    throw new Error('Layout must contain between 1 and 16 slots');
  }
  const source = await load(file);
  const output = await PDFDocument.create();
  const first = source.getPage(0);
  const { width, height } = first.getSize();
  const slotWidth = (width - margin * (columns + 1)) / columns;
  const slotHeight = (height - margin * (rows + 1)) / rows;
  const indices = source.getPageIndices();
  for (let offset = 0; offset < indices.length; offset += columns * rows) {
    const page = output.addPage([width, height]);
    for (let slot = 0; slot < columns * rows && offset + slot < indices.length; slot++) {
      const sourcePage = source.getPage(indices[offset + slot]);
      const embedded = await output.embedPage(sourcePage);
      const factor = Math.min(slotWidth / sourcePage.getWidth(), slotHeight / sourcePage.getHeight());
      const drawWidth = sourcePage.getWidth() * factor;
      const drawHeight = sourcePage.getHeight() * factor;
      const col = slot % columns;
      const row = Math.floor(slot / columns);
      const x = margin + col * (slotWidth + margin) + (slotWidth - drawWidth) / 2;
      const y = height - margin - (row + 1) * slotHeight - row * margin + (slotHeight - drawHeight) / 2;
      page.drawPage(embedded, { x, y, width: drawWidth, height: drawHeight });
    }
  }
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

/** Draw regular horizontal text onto every page. Unlike a watermark, this does not rotate or fade it. */
export async function addText(file: BoasPdfFile, text: string, options: { x?: number; y?: number; size?: number } = {}): Promise<Buffer> {
  if (!text.trim()) throw new Error('Text is required');
  const x = options.x ?? 36;
  const y = options.y ?? 36;
  const size = options.size ?? 12;
  if (![x, y, size].every(Number.isFinite) || size < 4 || size > 144) throw new Error('Use valid coordinates and a text size from 4 to 144');
  const pdf = await load(file);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const page of pdf.getPages()) page.drawText(text, { x, y, size, font, color: rgb(0, 0, 0) });
  return Buffer.from(await pdf.save());
}

/** Stamp the source filename on every page, a common paper-batch identification operation. */
export async function addFileName(file: BoasPdfFile): Promise<Buffer> {
  const label = file.name.replace(/\.pdf$/i, '').trim() || 'document';
  return addText(file, label, { x: 36, y: 18, size: 9 });
}

/** Place a PNG or JPEG image on every page at a predictable point-based size. */
export async function addImage(file: BoasPdfFile, imageFile: BoasPdfFile, options: { x?: number; y?: number; scale?: number } = {}): Promise<Buffer> {
  const x = options.x ?? 36;
  const y = options.y ?? 36;
  const scale = options.scale ?? 0.25;
  if (![x, y, scale].every(Number.isFinite) || scale <= 0 || scale > 4) throw new Error('Use valid image coordinates and a scale from 1% to 400%');
  const pdf = await load(file);
  const type = imageFile.mimeType?.toLowerCase() ?? '';
  const image = type === 'image/png' ? await pdf.embedPng(imageFile.buffer) : type === 'image/jpeg' || type === 'image/jpg' ? await pdf.embedJpg(imageFile.buffer) : null;
  if (!image) throw new Error('Image must be a PNG or JPEG');
  const dimensions = image.scale(scale);
  for (const page of pdf.getPages()) page.drawImage(image, { x, y, width: dimensions.width, height: dimensions.height });
  return Buffer.from(await pdf.save());
}

export async function flattenPdf(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  pdf.getForm().flatten();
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

/** Export only the requested inclusive page ranges, one PDF per range. */
export async function splitRanges(file: BoasPdfFile, ranges: Array<{ from: number; to: number }>): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (!ranges.length || ranges.some(({ from, to }) => !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > total)) {
    throw new Error(`Each range must be between 1 and ${total}`);
  }
  const zip = new JSZip();
  const base = file.name.replace(/\.pdf$/i, '') || 'document';
  for (const [index, { from, to }] of ranges.entries()) {
    const output = await PDFDocument.create();
    const indices = Array.from({ length: to - from + 1 }, (_, offset) => from - 1 + offset);
    (await output.copyPages(source, indices)).forEach((page) => output.addPage(page));
    zip.file(`${base}-pages-${from}-${to}${ranges.length > 1 ? `-${index + 1}` : ''}.pdf`, await output.save());
  }
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

export async function splitBySize(file: BoasPdfFile, maxMegabytes: number): Promise<Buffer> {
  if (!Number.isFinite(maxMegabytes) || maxMegabytes <= 0 || maxMegabytes > 100) throw new Error('Maximum size must be between 0 and 100 MB');
  const maxBytes = maxMegabytes * 1024 * 1024;
  const source = await load(file);
  const zip = new JSZip();
  const base = file.name.replace(/\.pdf$/i, '') || 'document';
  let part = 1;
  let start = 0;

  async function build(indices: number[]) {
    const output = await PDFDocument.create();
    (await output.copyPages(source, indices)).forEach((page) => output.addPage(page));
    return Buffer.from(await output.save());
  }

  while (start < source.getPageCount()) {
    let end = start + 1;
    let best = await build([start]);
    while (end < source.getPageCount()) {
      const candidateIndices = Array.from({ length: end - start + 1 }, (_, offset) => start + offset);
      const candidate = await build(candidateIndices);
      if (candidate.length > maxBytes && candidateIndices.length > 1) break;
      best = candidate;
      end++;
    }
    zip.file(`${base}-part-${part}.pdf`, best);
    part++;
    start = end;
  }

  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

export async function autoSplit(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const pageTexts = await extractPageTexts(file);
  const groups: number[][] = [];
  let current: number[] = [];
  for (const index of source.getPageIndices()) {
    if ((pageTexts[index] ?? '').trim()) {
      current.push(index);
    } else if (current.length) {
      groups.push(current);
      current = [];
    }
  }
  if (current.length) groups.push(current);
  if (!groups.length) throw new Error('Boas could not find non-blank pages to split');

  const zip = new JSZip();
  const base = file.name.replace(/\.pdf$/i, '') || 'document';
  for (const [index, group] of groups.entries()) {
    const output = await PDFDocument.create();
    (await output.copyPages(source, group)).forEach((page) => output.addPage(page));
    zip.file(`${base}-auto-part-${index + 1}.pdf`, await output.save());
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
