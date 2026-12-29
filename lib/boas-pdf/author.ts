import { PDFDocument, StandardFonts, rgb, type PDFFont } from '@cantoo/pdf-lib';
import JSZip from 'jszip';
import type { Token, Tokens } from 'marked';
import { BoasInputError, baseName, save, type BoasPdfFile } from './core';
import { drawable, fontFor } from './fonts';

export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'text'; text: string; indent?: number; marker?: string }
  | { type: 'code'; text: string }
  | { type: 'row'; cells: string[]; header?: boolean }
  | { type: 'rule' };

const PAGE = { width: 595.28, height: 841.89, margin: 54 };

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  const push = (word: string) => {
    if (font.widthOfTextAtSize(line + word, size) <= width) {
      line += word;
      return;
    }
    if (line.trim()) lines.push(line.trimEnd());
    line = '';
    let rest = word.trimStart();
    while (font.widthOfTextAtSize(rest, size) > width && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut = Math.min(cut - 1, Math.ceil(cut * 0.8));
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  };
  for (const word of text.match(/\s*\S+/g) ?? []) push(word);
  if (line.trim() || !lines.length) lines.push(line.trimEnd());
  return lines;
}

/** Lays blocks out on A4 pages. */
export async function blocksToPdf(blocks: Block[], title: string): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const all = blocks.map((block) => ('text' in block ? block.text : 'cells' in block ? block.cells.join('') : '')).join('');
  const regular = await fontFor(pdf, all);
  const bold = await fontFor(pdf, all, { bold: true });
  const code = blocks.some((block) => block.type === 'code') ? await pdf.embedFont(StandardFonts.Courier) : regular;
  const clean = (text: string) => drawable(regular, text.replace(/\t/g, '    '));
  const inner = PAGE.width - PAGE.margin * 2;
  let page = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - PAGE.margin;
  const need = (height: number) => {
    if (y - height >= PAGE.margin) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - PAGE.margin;
  };
  const write = (lines: string[], font: PDFFont, size: number, x: number) => {
    for (const line of lines) {
      need(size * 1.4);
      y -= size * 1.4;
      if (line) page.drawText(line, { x, y: y + size * 0.3, size, font });
    }
  };

  for (const [index, block] of blocks.entries()) {
    if (block.type === 'heading') {
      const size = [22, 17, 14, 12, 11, 11][block.level - 1] ?? 11;
      if (index) y -= size * 0.6;
      need(size * 3);
      write(wrap(bold, clean(block.text), size, inner), bold, size, PAGE.margin);
      y -= size * 0.3;
    } else if (block.type === 'text') {
      const x = PAGE.margin + (block.indent ?? 0) * 18;
      need(15.4);
      if (block.marker) page.drawText(drawable(regular, block.marker), { x: x - 14, y: y - 12.1, size: 11, font: regular });
      for (const line of block.text.split('\n')) write(wrap(regular, clean(line), 11, PAGE.width - PAGE.margin - x), regular, 11, x);
      y -= block.marker ? 2 : 7;
    } else if (block.type === 'code') {
      const width = Math.floor((inner - 12) / code.widthOfTextAtSize('0', 9));
      const lines = block.text.split('\n').flatMap((line) => drawable(code, line.replace(/\t/g, '    ')).match(new RegExp(`.{1,${width}}`, 'gu')) ?? ['']);
      write(lines, code, 9, PAGE.margin + 6);
      y -= 8;
    } else if (block.type === 'row') {
      const width = inner / Math.max(block.cells.length, 1);
      const font = block.header ? bold : regular;
      const cells = block.cells.map((cell) => wrap(font, clean(cell), 10, width - 8));
      const height = Math.min(Math.max(...cells.map((lines) => lines.length)) * 13 + 6, PAGE.height - PAGE.margin * 2);
      need(height);
      for (const [column, lines] of cells.entries()) {
        for (const [at, line] of lines.entries()) {
          if (line && at * 13 < height) page.drawText(line, { x: PAGE.margin + column * width + 2, y: y - 12 - at * 13, size: 10, font });
        }
      }
      y -= height;
      page.drawLine({ start: { x: PAGE.margin, y }, end: { x: PAGE.margin + inner, y }, thickness: block.header ? 1 : 0.4, color: rgb(0.6, 0.6, 0.6) });
      if (blocks[index + 1]?.type !== 'row') y -= 8;
    } else {
      need(16);
      y -= 8;
      page.drawLine({ start: { x: PAGE.margin, y }, end: { x: PAGE.margin + inner, y }, thickness: 0.6, color: rgb(0.6, 0.6, 0.6) });
      y -= 8;
    }
  }
  pdf.setTitle(title);
  return save(pdf);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', bull: '•', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };

function decode(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (whole, decimal, hex, named) => {
    if (named) return ENTITIES[named.toLowerCase()] ?? whole;
    const point = decimal ? Number(decimal) : Number.parseInt(hex, 16);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
  });
}

/** Keeps headings, paragraphs, lists, tables and code. Styling and scripts are left out. */
export function htmlToBlocks(html: string): Block[] {
  const source = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|head|template|noscript|svg)\b[\s\S]*?<\/\1\s*>/gi, '');
  const blocks: Block[] = [];
  const lists: Array<{ ordered: boolean; count: number }> = [];
  let text = '';
  let heading = 0;
  let pre = false;
  let marker: string | undefined;
  let row: { cells: string[]; header: boolean } | null = null;
  const flush = () => {
    const value = pre ? text.replace(/^\n|\n$/g, '') : text.replace(/[ \t\r\f]*\n[ \t\r\f]*/g, '\n').replace(/[^\S\n]+/g, ' ').trim();
    text = '';
    if (!value) return;
    if (pre) blocks.push({ type: 'code', text: value });
    else if (heading) blocks.push({ type: 'heading', level: heading, text: value.replace(/\n/g, ' ') });
    else blocks.push({ type: 'text', text: value, indent: lists.length, marker });
    marker = undefined;
  };
  for (const [, closing, tag, chunk] of source.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>|([^<]+|<)/gi)) {
    if (chunk !== undefined) {
      text += pre ? decode(chunk) : decode(chunk.replace(/\s+/g, ' '));
      continue;
    }
    const name = tag.toLowerCase();
    if (name === 'br') text += '\n';
    else if (name === 'td' || name === 'th') {
      if (closing && row) {
        row.cells.push(text.replace(/\s+/g, ' ').trim());
        row.header ||= name === 'th';
      }
      text = '';
    } else if (name === 'tr') {
      if (closing && row?.cells.length) blocks.push({ type: 'row', ...row });
      else flush();
      row = closing ? null : { cells: [], header: false };
      text = '';
    } else if (row) {
      if (/^(p|div|li)$/.test(name)) text += ' ';
    } else if (/^h[1-6]$/.test(name)) {
      flush();
      heading = closing ? 0 : Number(name[1]);
    } else if (name === 'pre') {
      flush();
      pre = !closing;
    } else if (name === 'ul' || name === 'ol') {
      flush();
      if (closing) lists.pop();
      else lists.push({ ordered: name === 'ol', count: 0 });
    } else if (name === 'li') {
      flush();
      const list = lists.at(-1);
      if (!closing) marker = list?.ordered ? `${++list.count}.` : '•';
    } else if (name === 'hr') {
      flush();
      blocks.push({ type: 'rule' });
    } else if (/^(p|div|section|article|header|footer|main|aside|nav|blockquote|table|thead|tbody|figure|figcaption|body|dl|dt|dd|address|form)$/.test(name)) {
      flush();
    }
  }
  flush();
  return blocks;
}

function inlineText(tokens: Token[] | undefined, fallback = ''): string {
  if (!tokens?.length) return decode(fallback);
  return tokens.map((token) => {
    if (token.type === 'br') return '\n';
    if (token.type === 'image') return token.text ? `[${token.text}]` : '';
    if (token.type === 'html') return '';
    const label = inlineText('tokens' in token ? token.tokens : undefined, 'text' in token ? String(token.text) : token.raw);
    if (token.type === 'link' && /^https?:/.test(token.href) && token.href !== label) return `${label} (${token.href})`;
    return label;
  }).join('');
}

export async function markdownToBlocks(markdown: string): Promise<Block[]> {
  const { lexer } = await import('marked');
  const blocks: Block[] = [];
  const visit = (tokens: Token[], indent: number) => {
    for (const token of tokens) {
      if (token.type === 'heading') blocks.push({ type: 'heading', level: token.depth, text: inlineText(token.tokens, token.text) });
      else if (token.type === 'code') blocks.push({ type: 'code', text: token.text });
      else if (token.type === 'hr') blocks.push({ type: 'rule' });
      else if (token.type === 'blockquote') visit(token.tokens ?? [], indent + 1);
      else if (token.type === 'html') blocks.push(...htmlToBlocks(token.text));
      else if (token.type === 'table') {
        const table = token as Tokens.Table;
        blocks.push({ type: 'row', header: true, cells: table.header.map((cell) => inlineText(cell.tokens, cell.text)) });
        for (const row of table.rows) blocks.push({ type: 'row', cells: row.map((cell) => inlineText(cell.tokens, cell.text)) });
      } else if (token.type === 'list') {
        const list = token as Tokens.List;
        for (const [index, item] of list.items.entries()) {
          const first = item.tokens.find((entry) => entry.type === 'text' || entry.type === 'paragraph');
          const label = item.task ? (item.checked ? '[x] ' : '[ ] ') : '';
          const marker = list.ordered ? `${Number(list.start || 1) + index}.` : '•';
          blocks.push({ type: 'text', indent: indent + 1, marker, text: label + (first ? inlineText((first as Tokens.Text).tokens, (first as Tokens.Text).text) : '') });
          visit(item.tokens.filter((entry) => entry !== first), indent + 1);
        }
      } else if (token.type === 'paragraph' || token.type === 'text') {
        blocks.push({ type: 'text', indent, text: inlineText(token.tokens, token.text) });
      }
    }
  };
  visit(lexer(markdown), 0);
  return blocks;
}

/** The named file itself, or the first match inside a ZIP. */
async function readSource(file: BoasPdfFile, pattern: RegExp, preferred: RegExp, kind: string) {
  if (!/\.zip$/i.test(file.name)) return { name: file.name, text: file.buffer.toString('utf8') };
  const zip = await JSZip.loadAsync(file.buffer).catch(() => {
    throw new BoasInputError(`${file.name} is not a readable ZIP file.`);
  });
  const entry = zip.file(preferred)[0] ?? zip.file(pattern)[0];
  if (!entry) throw new BoasInputError(`${file.name} must contain ${kind} file.`);
  return { name: entry.name.replace(/.*\//, ''), text: await entry.async('string') };
}

function requireContent(blocks: Block[], label: string) {
  if (!blocks.length) throw new BoasInputError(`${label} has no text to put in a PDF.`);
  return blocks;
}

export async function textToPdf(text: string, title = 'Document'): Promise<Buffer> {
  return blocksToPdf(requireContent(text.replace(/\r/g, '').split(/\n{2,}/).filter((part) => part.trim()).map((part) => ({ type: 'text', text: part })), title), title);
}

export async function htmlToPdf(file: BoasPdfFile): Promise<Buffer> {
  const { name, text } = await readSource(file, /\.html?$/i, /(^|\/)index\.html?$/i, 'an .html');
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text)?.[1].trim();
  return blocksToPdf(requireContent(htmlToBlocks(text), name), title ? decode(title) : baseName(name));
}

export async function markdownToPdf(file: BoasPdfFile): Promise<Buffer> {
  const { name, text } = await readSource(file, /\.(md|markdown)$/i, /(^|\/)(readme|index)\.md$/i, 'a .md');
  return blocksToPdf(requireContent(await markdownToBlocks(text), name), baseName(name));
}

const innerText = (value: string) => decode([...value.matchAll(/<(?:\w+:)?(t|tab|br)\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g)]
  .map(([, tag, text]) => (tag === 'tab' ? '\t' : tag === 'br' ? '\n' : text ?? '')).join(''));

async function officeToBlocks(file: BoasPdfFile): Promise<Block[]> {
  const zip = await JSZip.loadAsync(file.buffer).catch(() => {
    throw new BoasInputError(`${file.name} could not be opened. It may be damaged or protected with a password.`);
  });
  const read = async (path: string) => (await zip.file(path)?.async('string')) ?? '';
  const numbered = (pattern: RegExp) => zip.file(pattern).map((entry) => entry.name)
    .sort((a, b) => Number(/(\d+)\.xml$/.exec(a)?.[1]) - Number(/(\d+)\.xml$/.exec(b)?.[1]));

  if (/\.docx$/i.test(file.name)) {
    const blocks: Block[] = [];
    const paragraph = (source: string): Block | null => {
      const text = innerText(source);
      if (!text.trim()) return null;
      const level = /<w:pStyle w:val="(?:Heading|heading)\s*(\d)"/.exec(source)?.[1] ?? (/<w:pStyle w:val="Title"/.test(source) ? '1' : undefined);
      if (level) return { type: 'heading', level: Number(level), text };
      const list = /<w:numPr>/.test(source);
      return { type: 'text', text, indent: list ? Number(/<w:ilvl w:val="(\d)"/.exec(source)?.[1] ?? 0) + 1 : 0, marker: list ? '•' : undefined };
    };
    const body = await read('word/document.xml');
    for (const [part] of body.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g)) {
      if (part.startsWith('<w:tbl>')) {
        for (const [row] of part.matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)) {
          blocks.push({ type: 'row', cells: [...row.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map(([cell]) => innerText(cell)) });
        }
      } else {
        const block = paragraph(part);
        if (block) blocks.push(block);
      }
    }
    return blocks;
  }

  if (/\.pptx$/i.test(file.name)) {
    const blocks: Block[] = [];
    for (const [index, path] of numbered(/^ppt\/slides\/slide\d+\.xml$/).entries()) {
      const lines = [...(await read(path)).matchAll(/<a:p>[\s\S]*?<\/a:p>/g)].map(([part]) => innerText(part)).filter((text) => text.trim());
      if (index) blocks.push({ type: 'rule' });
      if (lines.length) blocks.push({ type: 'heading', level: 2, text: lines[0] }, ...lines.slice(1).map((text): Block => ({ type: 'text', text })));
    }
    return blocks;
  }

  const shared = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>[\s\S]*?<\/si>/g)].map(([entry]) => innerText(entry));
  const names = [...(await read('xl/workbook.xml')).matchAll(/<sheet\b[^>]*\bname="([^"]*)"/g)].map(([, label]) => decode(label));
  const blocks: Block[] = [];
  for (const [index, path] of numbered(/^xl\/worksheets\/sheet\d+\.xml$/).entries()) {
    const rows = [...(await read(path)).matchAll(/<row\b[\s\S]*?<\/row>/g)].map(([row]) => {
      const cells: string[] = [];
      for (const [, attributes, content] of row.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const letters = /\br="([A-Z]+)/.exec(attributes)?.[1];
        const column = letters ? [...letters].reduce((total, char) => total * 26 + char.charCodeAt(0) - 64, 0) - 1 : cells.length;
        if (column > 200) break;
        while (cells.length < column) cells.push('');
        const value = /<v>([\s\S]*?)<\/v>/.exec(content ?? '')?.[1] ?? '';
        cells[column] = /\bt="s"/.test(attributes) ? shared[Number(value)] ?? '' : /\bt="inlineStr"/.test(attributes) ? innerText(content ?? '') : decode(value);
      }
      return cells;
    }).filter((cells) => cells.some((cell) => cell.trim()));
    const width = Math.max(0, ...rows.map((row) => row.length));
    if (rows.length) blocks.push({ type: 'heading', level: 2, text: names[index] ?? `Sheet ${index + 1}` });
    for (const row of rows) blocks.push({ type: 'row', cells: Array.from({ length: width }, (_, column) => row[column] ?? '') });
  }
  return blocks;
}

function rtfToText(source: string): string {
  let text = '';
  let skip = 0;
  let depth = 0;
  for (const [token, word, argument] of source.matchAll(/\\([a-z]+)(-?\d+)? ?|\\'[\da-f]{2}|\\[^a-z]|[{}]|[^\\{}]+/gi)) {
    if (token === '{') depth++;
    else if (token === '}') {
      if (skip === depth) skip = 0;
      depth--;
    } else if (skip) continue;
    else if (token === '\\*' || /^(fonttbl|colortbl|stylesheet|info|pict)$/.test(word ?? '')) skip = depth;
    else if (word === 'par' || word === 'line') text += '\n';
    else if (word === 'tab') text += '\t';
    else if (word === 'u') text += String.fromCharCode(Number(argument) & 0xffff);
    else if (token.startsWith("\\'")) text += new TextDecoder('windows-1252').decode(Uint8Array.of(Number.parseInt(token.slice(2), 16)));
    else if (/^\\[\\{}]$/.test(token)) text += token[1];
    else if (!token.startsWith('\\')) text += token.replace(/[\r\n]/g, '');
  }
  // Writers follow \uN with a "?" for readers that don't know the code.
  return text.replace(/([^\x00-\x7f])\?/g, '$1');
}

export async function officeToPdf(file: BoasPdfFile): Promise<Buffer> {
  const title = baseName(file.name);
  if (/\.txt$/i.test(file.name)) return textToPdf(file.buffer.toString('utf8').replace(/^\ufeff/, ''), title);
  if (/\.rtf$/i.test(file.name)) return textToPdf(rtfToText(file.buffer.toString('latin1')), title);
  if (/\.(doc|xls|ppt)$/i.test(file.name)) throw new BoasInputError(`${file.name} is in the old Office format. Save it as .docx, .xlsx or .pptx first.`);
  if (!/\.(docx|xlsx|pptx)$/i.test(file.name)) throw new BoasInputError('Use a .docx, .xlsx, .pptx, .txt or .rtf file.');
  return blocksToPdf(requireContent(await officeToBlocks(file), file.name), title);
}
