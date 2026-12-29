import JSZip from 'jszip';
import { BoasInputError, baseName, type BoasPdfFile } from './core';
import { bodySize, readPages, toParagraphs, toRows, type PageText } from './text';

async function readable(file: BoasPdfFile): Promise<PageText[]> {
  const pages = await readPages(file);
  if (!pages.some((page) => page.lines.length)) {
    throw new BoasInputError(`${file.name} has no readable text: it looks like a scan. Turn on OCR, or run OCR Scan first.`);
  }
  return pages;
}

const xml = (value: string) => value
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

async function openXml(parts: Record<string, string>, types: Record<string, string>, relationships: Record<string, Array<[type: string, target: string]>>) {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', `${HEADER}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${Object.entries(types).map(([part, type]) => `<Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`).join('')}</Types>`);
  for (const [path, entries] of Object.entries(relationships)) {
    zip.file(path, `${HEADER}<Relationships xmlns="${PACKAGE}/relationships">${entries.map(([type, target], index) => `<Relationship Id="rId${index + 1}" Type="${OFFICE}/${type}" Target="${target}"/>`).join('')}</Relationships>`);
  }
  for (const [path, content] of Object.entries(parts)) zip.file(path, HEADER + content);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export async function pdfToMarkdown(file: BoasPdfFile): Promise<Buffer> {
  const pages = await readable(file);
  const body = bodySize(pages);
  const blocks = pages.flatMap((page) => toParagraphs(page, body).map(({ level, bullet, text }) => {
    if (level) return `${'#'.repeat(level)} ${text}`;
    return bullet ? text.replace(/^[•◦▪‣·*]\s+/, '- ') : text;
  }));
  return Buffer.from(`${blocks.join('\n\n').replace(/^(- .*)\n\n(?=- )/gm, '$1\n')}\n`, 'utf8');
}

export async function pdfToDocx(file: BoasPdfFile): Promise<Buffer> {
  const pages = await readable(file);
  const body = bodySize(pages);
  const paragraph = ({ level, text }: { level: number; text: string }, breakBefore: boolean) => {
    const runs = text.split('  ').map((part) => `<w:t xml:space="preserve">${xml(part)}</w:t>`).join('<w:tab/>');
    const style = level ? `<w:pStyle w:val="Heading${level}"/>` : '';
    return `<w:p><w:pPr>${style}${breakBefore ? '<w:pageBreakBefore/>' : ''}</w:pPr><w:r>${runs}</w:r></w:p>`;
  };
  const content = pages.map((page, index) => toParagraphs(page, body).map((entry, at) => paragraph(entry, index > 0 && at === 0)).join('')).join('');
  const heading = (level: number, size: number) => `<w:style w:type="paragraph" w:styleId="Heading${level}"><w:name w:val="heading ${level}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${level - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${size}"/></w:rPr></w:style>`;
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const twips = (points: number) => Math.round(points * 20);
  return openXml(
    {
      'word/document.xml': `<w:document ${W}><w:body>${content}<w:sectPr><w:pgSz w:w="${twips(pages[0].width)}" w:h="${twips(pages[0].height)}"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`,
      'word/styles.xml': `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${heading(1, 36)}${heading(2, 28)}${heading(3, 24)}</w:styles>`,
    },
    { 'word/document.xml': 'wordprocessingml.document.main', 'word/styles.xml': 'wordprocessingml.styles' },
    { '_rels/.rels': [['officeDocument', 'word/document.xml']], 'word/_rels/document.xml.rels': [['styles', 'styles.xml']] },
  );
}

function columnName(index: number): string {
  let label = '';
  for (let rest = index + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) label = String.fromCharCode(65 + ((rest - 1) % 26)) + label;
  return label;
}

/** Plain amounts become numbers. Codes that only look numeric, such as 00420, stay as text. */
function asNumber(cell: string): number | null {
  if (!/^-?(?:0|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{0,14})(?:\.\d+)?$/.test(cell)) return null;
  return Number(cell.replace(/,/g, ''));
}

/** `pages` lists the page numbers to export; leave it out for all of them. */
export async function pdfToXlsx(file: BoasPdfFile, pages?: (total: number) => number[]): Promise<Buffer> {
  const all = await readable(file);
  const chosen = pages?.(all.length) ?? all.map((_, index) => index + 1);
  const sheets = chosen.map((number) => ({ name: `Page ${number}`, rows: toRows(all[number - 1]) }));
  const cell = (text: string, row: number, column: number) => {
    if (!text) return '';
    const amount = asNumber(text);
    const ref = `${columnName(column)}${row + 1}`;
    return amount === null
      ? `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(text)}</t></is></c>`
      : `<c r="${ref}"><v>${amount}</v></c>`;
  };
  const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const paths = sheets.map((_, index) => `xl/worksheets/sheet${index + 1}.xml`);
  return openXml(
    {
      'xl/workbook.xml': `<workbook ${S} xmlns:r="${OFFICE}"><sheets>${sheets.map((sheet, index) => `<sheet name="${sheet.name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`,
      ...Object.fromEntries(sheets.map((sheet, index) => [
        paths[index],
        `<worksheet ${S}><sheetData>${sheet.rows.map((row, at) => `<row r="${at + 1}">${row.map((text, column) => cell(text, at, column)).join('')}</row>`).join('')}</sheetData></worksheet>`,
      ])),
    },
    { 'xl/workbook.xml': 'spreadsheetml.sheet.main', ...Object.fromEntries(paths.map((path) => [path, 'spreadsheetml.worksheet'])) },
    {
      '_rels/.rels': [['officeDocument', 'xl/workbook.xml']],
      'xl/_rels/workbook.xml.rels': paths.map((path) => ['worksheet', path.replace('xl/', '')] as [string, string]),
    },
  );
}

export async function pdfToCsv(file: BoasPdfFile): Promise<Buffer> {
  const cell = (value: string) => {
    // A cell starting with = + or @ would run as a formula when the file is opened.
    const safe = /^[=+@]/.test(value) && asNumber(value) === null ? `'${value}` : value;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const rows = (await readable(file)).flatMap(toRows).map((row) => row.map(cell).join(','));
  // The leading mark tells Excel the file is UTF-8.
  return Buffer.from(`\ufeff${rows.join('\r\n')}\r\n`, 'utf8');
}

export async function pdfToRtf(file: BoasPdfFile): Promise<Buffer> {
  const pages = await readable(file);
  const body = bodySize(pages);
  const encodeText = (text: string) => text.replace(/[\\{}]/g, '\\$&').replace(/ {2}/g, '\\tab ')
    .replace(/[^\x00-\x7f]/g, (char) => `\\u${(char.charCodeAt(0) << 16) >> 16}?`);
  const content = pages.map((page) => toParagraphs(page, body)
    .map(({ level, text }) => (level ? `{\\b\\fs${42 - level * 6} ${encodeText(text)}}\\par` : `${encodeText(text)}\\par`)).join('\n')).join('\n\\page\n');
  return Buffer.from(`{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Helvetica;}}\\f0\\fs22\\sa120\n${content}\n}`, 'latin1');
}

/** One slide per page, with every line as editable text where it sat on the page. */
export async function pdfToPptx(file: BoasPdfFile): Promise<Buffer> {
  const pages = await readable(file);
  const { default: PptxGenJS } = await import('pptxgenjs');
  const deck = new PptxGenJS();
  const [{ width, height }] = pages;
  deck.defineLayout({ name: 'PAGE', width: width / 72, height: height / 72 });
  deck.layout = 'PAGE';
  deck.title = baseName(file.name);
  for (const page of pages) {
    const slide = deck.addSlide();
    const fit = Math.min(width / page.width, height / page.height);
    for (const line of page.lines) {
      for (const cell of line.cells) {
        const size = line.size * fit;
        slide.addText(cell.text, {
          x: (cell.x * fit) / 72,
          y: ((page.height - line.y) * fit - size) / 72,
          w: ((cell.right - cell.x) * fit * 1.08 + 4) / 72,
          h: (size * 1.3) / 72,
          fontSize: Math.max(1, Math.round(size * 10) / 10),
          fontFace: 'Arial',
          margin: 0,
          wrap: false,
          valign: 'top',
        });
      }
    }
  }
  return (await deck.write({ outputType: 'nodebuffer' })) as Buffer;
}
